"""Génère les 10 PDF fictifs de pdf_fictifs/ et un PDF « scanné » sans texte (scan_fictif.pdf).

Outil de l'équipe, pas une dépendance du composant : pip install fpdf2, puis, depuis la racine
du dépôt, python -m ia.donnees.generer_pdf_fictifs
"""

from pathlib import Path

from fpdf import FPDF

from ia.donnees.conventions_fictives import CONVENTIONS

DOSSIER = Path(__file__).parent / "pdf_fictifs"


def ecrire_pdf(texte: str, chemin: Path) -> None:
    pdf = FPDF(format="A4")
    pdf.set_creator("ConvenTrack - données fictives")
    pdf.set_margins(20, 20, 20)
    pdf.add_page()
    titre, *corps = texte.strip().splitlines()
    pdf.set_font("Helvetica", "B", 14)
    pdf.multi_cell(0, 8, titre, new_x="LMARGIN", new_y="NEXT")
    pdf.ln(4)
    pdf.set_font("Helvetica", size=11)
    for ligne in corps:
        if ligne.strip():
            pdf.multi_cell(0, 6, ligne, new_x="LMARGIN", new_y="NEXT")
        else:
            pdf.ln(4)
    pdf.output(str(chemin))


def ecrire_scan(chemin: Path) -> None:
    """Une page sans couche texte, comme un PDF scanné (scénario 2 de US-09)."""
    pdf = FPDF(format="A4")
    pdf.add_page()
    for i in range(30):
        pdf.rect(20, 20 + 8 * i, 120 + (i * 7) % 50, 3, style="F")
    pdf.output(str(chemin))


def main() -> None:
    DOSSIER.mkdir(exist_ok=True)
    for nom, texte in CONVENTIONS.items():
        ecrire_pdf(texte, DOSSIER / nom)
    ecrire_scan(DOSSIER / "scan_fictif.pdf")
    print(f"{len(CONVENTIONS) + 1} PDF écrits dans {DOSSIER}")


if __name__ == "__main__":
    main()
