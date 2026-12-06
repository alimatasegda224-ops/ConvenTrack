"""Génère les 15 PDF du corpus de validation (outil d'équipe, dépend de reportlab).

Lancement, depuis la racine du dépôt : python -m ia.donnees.validation.generer_pdf
"""

from pathlib import Path

from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import cm
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table

from ia.donnees.validation.conventions import CONVENTIONS

DOSSIER = Path(__file__).parent / "pdf"
_st = getSampleStyleSheet()
STYLES = {
    "T": ParagraphStyle("T", parent=_st["Title"], fontSize=14, leading=18),
    "C": ParagraphStyle("C", parent=_st["BodyText"], alignment=1),
    "H": ParagraphStyle("H", parent=_st["Heading4"], spaceBefore=8, spaceAfter=3),
    "P": ParagraphStyle("P", parent=_st["BodyText"], fontSize=10.5, leading=14.5, alignment=4),
}


def blocs(texte: list) -> list:
    sortie: list = [Paragraph("DOCUMENT FICTIF : à usage de test uniquement", STYLES["C"])]
    for balise, contenu in texte:
        if balise == "S":  # tableau de signatures : une colonne par partie
            sortie += [Spacer(1, 14), Table([contenu, [""] * len(contenu)], rowHeights=[16, 40])]
        elif balise == "S2":  # chaque partie signe à un lieu et une date différents
            sortie += [
                Spacer(1, 14),
                Table(
                    [[p for p, _ in contenu], [d for _, d in contenu], [""] * len(contenu)],
                    rowHeights=[16, 16, 40],
                ),
            ]
        else:
            sortie.append(Paragraph(contenu, STYLES[balise]))
    return sortie


def main() -> None:
    DOSSIER.mkdir(exist_ok=True)
    for c in CONVENTIONS:
        SimpleDocTemplate(
            str(DOSSIER / c["fichier"]),
            pagesize=A4,
            leftMargin=2.2 * cm,
            rightMargin=2.2 * cm,
            title=c["fichier"],
        ).build(blocs(c["texte"]))
    print(f"{len(CONVENTIONS)} PDF écrits dans {DOSSIER}")


if __name__ == "__main__":
    main()
