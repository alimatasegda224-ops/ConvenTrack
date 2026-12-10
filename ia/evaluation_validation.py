"""Fiabilité sur le corpus de validation (15 conventions jamais vues) : règles seules et modèle.

Champ juste :
- valeur attendue absente (None) : juste si rien n'est proposé ;
- dates, durée, type, tacite reconduction : égalité ;
- référence, partenaire, responsable : égalité sans casse ni accents ;
- objet et intitulé : l'un contient l'autre, ou similarité difflib d'au moins 0,7.
Un champ faux non vide est compté à part : c'est l'erreur la plus grave, car elle peut être
validée sans être vue.

Lancement, depuis la racine du dépôt (le modèle est lu dans CHEMIN_MODELE_IA ou en argument) :
    python -m ia.evaluation_validation [chemin_du_modele.gguf]
Le rapport est écrit dans ia/donnees/validation/RESULTATS.md.
"""

import os
import sys
import time
from difflib import SequenceMatcher
from pathlib import Path

from ia.donnees.validation.conventions import CONVENTIONS
from ia.extracteurs.extracteur_llm import ExtracteurLlm
from ia.extracteurs.extracteur_regex import ExtracteurRegex
from ia.lecteur_pdf import LecteurPdf
from ia.metadonnees_proposees import MetadonneesProposees
from ia.normalisation import sans_accents

DOSSIER = Path(__file__).parent / "donnees" / "validation"
CHAMPS = [
    "reference",
    "intitule",
    "objet",
    "type_convention",
    "partenaire",
    "date_signature",
    "date_effet",
    "duree_mois",
    "date_fin",
    "tacite_reconduction",
    "responsable_suivi",
]


def _cle(v: object) -> str:
    return sans_accents(str(v)).replace("(fictif)", "").strip(" .")


def champ_juste(champ: str, propose: object, attendu: object) -> bool:
    if attendu is None:
        return propose is None
    if propose is None:
        return False
    if champ in ("objet", "intitule"):
        a, b = _cle(propose), _cle(attendu)
        return a in b or b in a or SequenceMatcher(None, a, b).ratio() >= 0.7
    if champ in ("reference", "partenaire", "responsable_suivi"):
        return _cle(propose) == _cle(attendu)
    if champ.startswith("date_"):
        return str(propose) == str(attendu)
    return propose == attendu


def evaluer(propositions: dict[str, MetadonneesProposees]) -> tuple[dict, int, list[str]]:
    par_champ = dict.fromkeys(CHAMPS, 0)
    faux_non_vides, erreurs = 0, []
    for c in CONVENTIONS:
        p = propositions[c["fichier"]]
        for champ in CHAMPS:
            valeur, attendu = getattr(p, champ).valeur, c["attendu"][champ]
            if champ_juste(champ, valeur, attendu):
                par_champ[champ] += 1
            else:
                faux_non_vides += valeur is not None
                erreurs.append(
                    f"{c['fichier']} · {champ} : proposé {valeur!r}, attendu {attendu!r}"
                )
    return par_champ, faux_non_vides, erreurs


def main() -> None:
    modele = sys.argv[1] if len(sys.argv) > 1 else os.environ.get("CHEMIN_MODELE_IA", "")
    textes = {
        c["fichier"]: LecteurPdf().lire_texte(DOSSIER / "pdf" / c["fichier"]) for c in CONVENTIONS
    }
    regles = {n: ExtracteurRegex().extraire_metadonnees(t) for n, t in textes.items()}
    llm, durees = {}, []
    extracteur = ExtracteurLlm(modele)
    for n, t in textes.items():
        debut = time.time()
        llm[n] = extracteur.extraire_metadonnees(t)
        durees.append(time.time() - debut)
        print(f"{n} : {durees[-1]:.0f} s", flush=True)

    n = len(CONVENTIONS)
    total = n * len(CHAMPS)
    r_champs, r_faux, _ = evaluer(regles)
    l_champs, l_faux, l_erreurs = evaluer(llm)
    lignes = [
        "# Fiabilité de l'extraction : corpus de validation (15 conventions fictives)",
        "",
        f"Modèle : `{Path(modele).name if modele else 'aucun'}` · durée moyenne par PDF : "
        f"{sum(durees) / n:.0f} s (min {min(durees):.0f} s, max {max(durees):.0f} s).",
        "",
        "| Champ | Règles seules | Modèle + règles |",
        "|---|---|---|",
    ]
    lignes += [f"| {c} | {r_champs[c]}/{n} | {l_champs[c]}/{n} |" for c in CHAMPS]
    rj, lj = sum(r_champs.values()), sum(l_champs.values())
    lignes += [
        f"| **Total** | **{rj}/{total} ({rj / total:.0%})** "
        f"| **{lj}/{total} ({lj / total:.0%})** |",
        f"| Champs faux non vides | {r_faux} | {l_faux} |",
        "",
        "## Erreurs restantes (modèle + règles)",
        "",
        *[f"- {e}" for e in l_erreurs],
        "",
    ]
    (DOSSIER / "RESULTATS.md").write_text("\n".join(lignes), encoding="utf-8")
    print("\n".join(lignes))


if __name__ == "__main__":
    main()
