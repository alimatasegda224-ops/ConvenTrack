"""Extraction locale de métadonnées sans écriture métier (RG-11)."""

from pathlib import Path

from sqlalchemy import func, select

from backend.comptes.modeles.journal_modification import JournalModification
from backend.conventions.services.service_extraction import extraire


def test_extraction_retourne_metadonnees_du_pdf_fictif_sans_persister(db_session):
    chemin = Path(__file__).parents[3] / "ia/donnees/pdf_fictifs/pdf_01.pdf"
    avant = db_session.scalar(select(func.count()).select_from(JournalModification))
    proposition = extraire(chemin.read_bytes())
    apres = db_session.scalar(select(func.count()).select_from(JournalModification))
    assert proposition["dateEffet"]["valeur"] == "2026-04-01"
    assert proposition["partenaire"]["valeur"] == "Université Alpha (fictif)"
    assert apres == avant
