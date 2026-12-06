"""ExtracteurLlm : version 2 du composant, petit modèle de langage local + règles en secours.

Le modèle (GGUF, exécuté sur le processeur par llama-cpp-python) lit le texte et propose les
champs avec leur extrait source. Rien ne sort de la machine. Chaque proposition est contrôlée :

1. l'extrait cité doit se trouver mot pour mot dans le texte, sinon le champ est écarté
   (garde-fou contre les valeurs inventées : un champ vide vaut mieux qu'un champ faux) ;
2. les valeurs doivent avoir le bon format (date réelle, durée entre 1 et 600 mois) ;
3. un champ que le modèle n'a pas trouvé, ou dont la proposition est écartée, reprend la valeur
   de l'ExtracteurRegex ; si les deux divergent, un avertissement le signale ;
4. la cohérence des dates et de la durée (RG-02) est contrôlée comme dans la version 1.

Si le modèle ou la bibliothèque manquent, ou si l'appel échoue, l'extraction se fait par les
seules règles (ExtracteurRegex), avec un avertissement.
"""

import json
import os
import re
import threading
from collections.abc import Callable
from datetime import date
from pathlib import Path

from ia.extracteurs.extracteur_regex import LONGUEUR_EXTRAIT, ExtracteurRegex
from ia.metadonnees_proposees import ChampPropose, MetadonneesProposees
from ia.normalisation import en_ligne, normaliser, sans_accents

# Le texte envoyé au modèle : le début (parties, objet, durée) et la fin (lieu et date de
# signature). Au-delà, la fenêtre de contexte et le temps de calcul sur processeur explosent.
CARACTERES_DEBUT = 9000
CARACTERES_FIN = 2500
TAILLE_CONTEXTE = 6144
JETONS_REPONSE = 700

CHAMPS = (
    "reference",
    "partenaire",
    "objet",
    "date_signature",
    "date_effet",
    "date_fin",
    "duree_mois",
    "intitule",
    "type_convention",
    "tacite_reconduction",
    "responsable_suivi",
)
# Types de convention du formulaire (frontend/src/api/catalogues.ts, table type_convention).
TYPES_CONVENTION = ("Académique", "Formation", "Mobilité", "Recherche", "Stage")
LIBELLES = {
    "reference": "la référence",
    "partenaire": "le partenaire",
    "objet": "l'objet",
    "date_signature": "la date de signature",
    "date_effet": "la date d'effet",
    "date_fin": "la date de fin",
    "duree_mois": "la durée",
    "intitule": "l'intitulé",
    "type_convention": "le type",
    "tacite_reconduction": "la tacite reconduction",
    "responsable_suivi": "le responsable de suivi",
}

CONSIGNE = """Tu extrais les métadonnées d'une convention de partenariat signée par l'institut 2iE.
Réponds uniquement en JSON. Pour chaque champ, donne "valeur" et "extrait" :
- "extrait" est un passage COPIÉ MOT POUR MOT du texte (60 caractères au plus) qui justifie
  la valeur ;
- si l'information n'est pas écrite dans le texte, mets "valeur": null et "extrait": null ;
- n'invente rien, ne déduis pas une date qui n'est pas écrite.
Champs :
- reference : numéro ou référence du document (ex. « CONV-2026-001 », « 2iE/DRI/2027-017 ») ;
- partenaire : nom de l'organisme signataire autre que le 2iE, sans sigle ni article ;
- objet : l'objet ou la finalité de la convention, en une phrase ;
- date_signature : date (AAAA-MM-JJ) à laquelle la convention est signée ; s'il y a plusieurs
  signatures, la plus tardive ;
- date_effet : date (AAAA-MM-JJ) d'entrée en vigueur ; si elle entre en vigueur « à la date de
  signature », reprends la date de signature avec cet extrait ;
- date_fin : date (AAAA-MM-JJ) de fin si elle est écrite ;
- duree_mois : durée de validité en mois (nombre entier) ; un préavis ou un délai n'est pas une
  durée de validité ;
- intitule : titre de la convention tel qu'il est écrit (ex. « Convention de partenariat pour
  l'accueil de stagiaires ») ; s'il n'y a qu'un titre générique, complète-le par l'objet en
  quelques mots, avec pour extrait le titre ;
- type_convention : un seul mot parmi Académique, Formation, Mobilité, Recherche, Stage,
  celui qui décrit le mieux l'objet ;
- tacite_reconduction : true si la convention se renouvelle automatiquement (tacite
  reconduction), false si le renouvellement exige un avenant ou un accord écrit, null si rien
  n'est dit ;
- responsable_suivi : prénom et nom de la personne chargée du suivi pour le 2iE, si elle est
  nommée (sans « M. » ni « Mme »)."""

_SCHEMA_CHAMP = {
    "type": "object",
    "properties": {
        "valeur": {"type": ["string", "integer", "boolean", "null"]},
        "extrait": {"type": ["string", "null"]},
    },
    "required": ["valeur", "extrait"],
}
SCHEMA = {
    "type": "object",
    "properties": {c: _SCHEMA_CHAMP for c in CHAMPS},
    "required": list(CHAMPS),
}

RE_ISO = re.compile(r"^\d{4}-\d{2}-\d{2}$")

# Un seul modèle chargé par processus (2 Go en mémoire, plusieurs secondes de chargement).
_modeles: dict[str, object] = {}
_verrou = threading.Lock()

Generateur = Callable[[str, str], str]
"""(consigne, texte) -> réponse JSON brute du modèle ; remplaçable dans les tests."""


def _cle(texte: str) -> str:
    """Forme de comparaison : sans accents, minuscules, espaces et apostrophes unifiés."""
    return sans_accents(normaliser(texte).replace("\n", " "))


def _extrait(texte: str) -> str:
    return en_ligne(texte)[:LONGUEUR_EXTRAIT]


def texte_pour_modele(texte: str) -> str:
    t = normaliser(texte)
    if len(t) <= CARACTERES_DEBUT + CARACTERES_FIN:
        return t
    return t[:CARACTERES_DEBUT] + "\n[…]\n" + t[-CARACTERES_FIN:]


def generateur_llama(chemin_modele: str) -> Generateur:
    """Appel du modèle GGUF par llama-cpp-python, sortie JSON contrainte par le schéma."""

    def generer(consigne: str, texte: str) -> str:
        with _verrou:
            modele = _modeles.get(chemin_modele)
            if modele is None:
                from llama_cpp import Llama  # import tardif : bibliothèque facultative

                modele = Llama(
                    model_path=chemin_modele,
                    n_ctx=TAILLE_CONTEXTE,
                    n_threads=max(1, (os.cpu_count() or 2) // 2),
                    verbose=False,
                )
                _modeles[chemin_modele] = modele
            reponse = modele.create_chat_completion(  # type: ignore[attr-defined]
                messages=[
                    {"role": "system", "content": consigne},
                    {"role": "user", "content": texte},
                ],
                response_format={"type": "json_object", "schema": SCHEMA},
                temperature=0,
                max_tokens=JETONS_REPONSE,
            )
        return reponse["choices"][0]["message"]["content"]

    return generer


class ExtracteurLlm:
    def __init__(
        self,
        chemin_modele: str | None = None,
        generateur: Generateur | None = None,
        secours: ExtracteurRegex | None = None,
    ) -> None:
        self.secours = secours or ExtracteurRegex()
        if generateur is not None:
            self.generateur: Generateur | None = generateur
        elif chemin_modele and Path(chemin_modele).is_file():
            self.generateur = generateur_llama(chemin_modele)
        else:
            self.generateur = None

    def extraire_metadonnees(self, texte: str) -> MetadonneesProposees:
        regles = self.secours.extraire_metadonnees(texte)
        if self.generateur is None:
            regles.avertissements.append(
                "Modèle d'IA local indisponible : propositions faites par les seules règles."
            )
            return regles
        try:
            brut = json.loads(self.generateur(CONSIGNE, texte_pour_modele(texte)))
        except Exception:  # noqa: BLE001 : toute panne du modèle bascule sur les règles
            regles.avertissements.append(
                "Le modèle d'IA local n'a pas répondu : propositions faites par les seules règles."
            )
            return regles
        return self._fusionner(texte, brut if isinstance(brut, dict) else {}, regles)

    # ── Contrôle des propositions du modèle ─────────────────────────────────
    def _valider(self, champ: str, proposition: object, texte_cle: str) -> ChampPropose | None:
        if not isinstance(proposition, dict):
            return None
        valeur, extrait = proposition.get("valeur"), proposition.get("extrait")
        if valeur is None or valeur == "" or not isinstance(extrait, str) or not extrait.strip():
            return None
        if _cle(extrait) not in texte_cle:  # extrait inventé ou reformulé : écarté
            return None
        if champ.startswith("date_"):
            if not isinstance(valeur, str) or not RE_ISO.match(valeur):
                return None
            try:
                valeur = date.fromisoformat(valeur)
            except ValueError:
                return None
        elif champ == "tacite_reconduction":
            # Le modèle écrit parfois le booléen en texte (« true », « oui »).
            if isinstance(valeur, str):
                valeur = {"true": True, "oui": True, "false": False, "non": False}.get(
                    valeur.strip().lower(), valeur
                )
            if not isinstance(valeur, bool):
                return None
        elif champ == "type_convention":
            types = {_cle(t): t for t in TYPES_CONVENTION}
            if not isinstance(valeur, str) or _cle(valeur) not in types:
                return None
            valeur = types[_cle(valeur)]
        elif champ == "duree_mois":
            try:
                valeur = int(valeur)
            except (TypeError, ValueError):
                return None
            if not 1 <= valeur <= 600:
                return None
        else:
            valeur = en_ligne(str(valeur))
            if champ == "responsable_suivi":
                valeur = re.sub(r"^(?:M\.|Mme|Mlle|Dr)\s+", "", valeur)
                valeur = re.sub(r"\s*\(fictif\)$", "", valeur, flags=re.IGNORECASE)
            if champ in ("reference", "partenaire", "responsable_suivi") and (
                _cle(valeur) not in texte_cle
            ):
                return None  # un nom ou une référence doit figurer tel quel dans le texte
        return ChampPropose(valeur, _extrait(extrait))

    def _fusionner(
        self, texte: str, brut: dict, regles: MetadonneesProposees
    ) -> MetadonneesProposees:
        texte_cle = _cle(texte)
        resultat = MetadonneesProposees()
        for champ in CHAMPS:
            du_modele = self._valider(champ, brut.get(champ), texte_cle)
            des_regles: ChampPropose = getattr(regles, champ)
            # La date de fin calculée par les règles (RG-02) est refaite plus bas.
            if champ == "date_fin" and des_regles.extrait and "calculée" in des_regles.extrait:
                des_regles = ChampPropose()
            if du_modele is None:
                setattr(resultat, champ, des_regles)
                continue
            setattr(resultat, champ, du_modele)
            autre = des_regles.valeur
            a, b = _cle(str(autre)).rstrip(". "), _cle(str(du_modele.valeur)).rstrip(". ")
            # Un objet plus court contenu dans l'autre n'est pas une autre lecture.
            meme = a == b or (champ == "objet" and (a in b or b in a))
            if autre is not None and not meme:
                resultat.avertissements.append(
                    f"Deux lectures possibles pour {LIBELLES[champ]} : « {du_modele.valeur} » "
                    f"(modèle) ou « {autre} » (règles) : à vérifier."
                )
        self.secours._coherence(resultat)
        resultat.avertissements.extend(
            a
            for a in regles.avertissements
            if a not in resultat.avertissements and "RG-02" not in a
        )
        return resultat
