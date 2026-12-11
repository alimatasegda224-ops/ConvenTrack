"""Stockage privé et versions de référence des PDF (RG-08)."""


import pytest

from backend.commun.erreurs import ErreurMetier
from backend.documents.modeles.version_document import VersionDocument
from backend.documents.services.service_documents import deposer, designer_reference


def test_depot_version_et_changement_de_reference(db_session, jeu, tmp_path):
    convention = jeu["creer_convention"]()
    acteur = jeu["utilisateurs"]["gestionnaire"]
    v1 = deposer(db_session, convention.id, acteur, "v1.pdf", b"%PDF-1.4 v1", tmp_path)
    v2 = deposer(db_session, convention.id, acteur, "v2.pdf", b"%PDF-1.4 v2", tmp_path)
    assert v1.est_reference and not v2.est_reference
    choisie = designer_reference(db_session, convention.id, 2, acteur)
    assert choisie.est_reference
    versions = db_session.query(VersionDocument).filter_by(convention_id=convention.id).all()
    assert [v.numero for v in versions if v.est_reference] == [2]
    assert all((tmp_path / v.chemin_stockage.split("/")[-1]).is_file() for v in versions)


def test_depot_refuse_un_fichier_non_pdf_sans_creer_de_version(db_session, jeu, tmp_path):
    convention = jeu["creer_convention"]()
    with pytest.raises(ErreurMetier) as erreur:
        deposer(
            db_session,
            convention.id,
            jeu["utilisateurs"]["gestionnaire"],
            "fichier.docx",
            b"PK not a PDF",
            tmp_path,
        )
    assert erreur.value.code == "PDF_INVALIDE"
    assert db_session.query(VersionDocument).count() == 0
