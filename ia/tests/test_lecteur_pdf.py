"""LecteurPdf : texte d'un PDF, PDF scanné (TEXTE_NON_LISIBLE), fichier qui n'est pas un PDF."""

from pathlib import Path

import pytest

pytest.importorskip("pdfplumber")

from ia.lecteur_pdf import LecteurPdf, PdfInvalide, TexteNonLisible  # noqa: E402

DOSSIER_PDF = Path(__file__).parents[1] / "donnees" / "pdf_fictifs"


def test_lit_le_texte_depuis_un_chemin_ou_des_octets():
    chemin = DOSSIER_PDF / "pdf_01.pdf"
    assert "Université Alpha (fictif)" in LecteurPdf().lire_texte(chemin)
    assert "prend effet" in LecteurPdf().lire_texte(chemin.read_bytes())


def test_pdf_scanne_texte_non_lisible():
    with pytest.raises(TexteNonLisible, match="Texte non lisible : saisie manuelle"):
        LecteurPdf().lire_texte(DOSSIER_PDF / "scan_fictif.pdf")


def test_fichier_qui_n_est_pas_un_pdf():
    with pytest.raises(PdfInvalide):
        LecteurPdf().lire_texte(b"PK\x03\x04 ceci est un .docx")
