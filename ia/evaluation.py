"""Mesure de l'objectif O4 (L2 partie 7) : champs justes / 60 sur les 10 PDF fictifs.

Champ juste : valeur égale à l'attendu après normalisation (dates AAAA-MM-JJ, durée en mois,
partenaire sans casse ni accents) ; pour l'objet, similarité difflib d'au moins 0,8.
Un champ vide compte comme faux.

Lancement, depuis la racine du dépôt : python -m ia.evaluation
"""

import json
from dataclasses import dataclass, field
from difflib import SequenceMatcher
from pathlib import Path

from ia.metadonnees_proposees import MetadonneesProposees
from ia.normalisation import sans_accents

CHAMPS_CLES = ["date_signature", "date_effet", "date_fin", "duree_mois", "objet", "partenaire"]
SEUIL_O4 = 0.70
SEUIL_OBJET = 0.8
DOSSIER_DONNEES = Path(__file__).parent / "donnees"


def charger_verite() -> dict[str, dict]:
    verite = json.loads((DOSSIER_DONNEES / "verite_terrain.json").read_text(encoding="utf-8"))
    return {k: v for k, v in verite.items() if not k.startswith("_")}


def champ_juste(champ: str, propose: object, attendu: object) -> bool:
    if propose is None or attendu is None:
        return False
    if champ == "objet":
        a, b = sans_accents(str(propose)), sans_accents(str(attendu))
        return SequenceMatcher(None, a, b).ratio() >= SEUIL_OBJET
    if champ == "partenaire":
        return sans_accents(str(propose)) == sans_accents(str(attendu))
    if champ.startswith("date_"):
        return str(propose) == str(attendu)  # date.isoformat() == « AAAA-MM-JJ »
    return propose == attendu


@dataclass
class Resultat:
    justes: int = 0
    total: int = 0
    faux_non_vides: int = 0  # à réduire en priorité : une valeur fausse peut être validée
    par_champ: dict[str, int] = field(default_factory=dict)
    erreurs: list[str] = field(default_factory=list)

    @property
    def taux(self) -> float:
        return self.justes / self.total if self.total else 0.0


def evaluer(propositions: dict[str, MetadonneesProposees], verite: dict[str, dict]) -> Resultat:
    r = Resultat(par_champ=dict.fromkeys(CHAMPS_CLES, 0))
    for nom, attendus in verite.items():
        propose = propositions[nom]
        for champ in CHAMPS_CLES:
            valeur = getattr(propose, champ).valeur
            r.total += 1
            if champ_juste(champ, valeur, attendus[champ]):
                r.justes += 1
                r.par_champ[champ] += 1
            else:
                r.faux_non_vides += valeur is not None
                r.erreurs.append(f"{nom} {champ} : proposé {valeur!r}, attendu {attendus[champ]!r}")
    return r


def rapport(r: Resultat, titre: str) -> str:
    n = r.total // len(CHAMPS_CLES)
    lignes = [
        f"{titre} : {r.justes}/{r.total} champs justes ({r.taux:.0%}), seuil O4 {SEUIL_O4:.0%}"
    ]
    lignes += [f"  {champ:<15} {juste}/{n}" for champ, juste in r.par_champ.items()]
    lignes.append(f"  champs faux non vides : {r.faux_non_vides}")
    lignes += [f"  - {e}" for e in r.erreurs]
    return "\n".join(lignes)


def main() -> None:
    from ia.donnees.conventions_fictives import CONTROLE, MISE_AU_POINT
    from ia.extracteurs.extracteur_regex import ExtracteurRegex
    from ia.lecteur_pdf import LecteurPdf

    lecteur, extracteur, verite = LecteurPdf(), ExtracteurRegex(), charger_verite()
    dossier = DOSSIER_DONNEES / "pdf_fictifs"
    propositions = {
        nom: extracteur.extraire_metadonnees(lecteur.lire_texte(dossier / nom)) for nom in verite
    }
    for titre, noms in [
        ("PDF 1 à 10", list(verite)),
        ("Mise au point (PDF 1 à 6)", MISE_AU_POINT),
        ("Contrôle (PDF 7 à 10)", CONTROLE),
    ]:
        print(rapport(evaluer(propositions, {n: verite[n] for n in noms}), titre))


if __name__ == "__main__":
    main()
