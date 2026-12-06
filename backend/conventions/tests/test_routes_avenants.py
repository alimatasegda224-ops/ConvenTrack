"""Contrat HTTP du renouvellement par avenant (RG-07)."""

from datetime import date

import pytest
from fastapi.testclient import TestClient

from backend.commun.base_de_donnees import obtenir_session
from backend.commun.securite import NOM_COOKIE, creer_jeton
from backend.conventions.controleurs import routes_conventions
from backend.documents.modeles.version_document import VersionDocument
from backend.main import app


@pytest.fixture
def client_api(db_session):
    def session_test():
        yield db_session

    app.dependency_overrides[obtenir_session] = session_test
    client = TestClient(app)
    yield client
    client.close()
    app.dependency_overrides.clear()


def connecter_gestionnaire(client, utilisateur):
    client.cookies.set(NOM_COOKIE, creer_jeton(utilisateur.id))


def test_rg07_avenant_prolonge_convention_et_archive_pdf(
    client_api, db_session, jeu, monkeypatch, tmp_path
):
    monkeypatch.setattr(routes_conventions, "DOSSIER_PDF", str(tmp_path))
    convention = jeu["creer_convention"](
        statut="A_RENOUVELER", fin=date(2026, 1, 1), effet=date(2025, 1, 1), duree=12
    )
    connecter_gestionnaire(client_api, jeu["utilisateurs"]["gestionnaire"])

    reponse = client_api.post(
        f"/api/conventions/{convention.id}/avenants",
        data={"nouvelleDateFin": "2027-01-01"},
        files={"pdf": ("avenant.pdf", b"%PDF-1.4 avenant fictif", "application/pdf")},
    )

    assert reponse.status_code == 200
    assert reponse.json()["dateFin"] == "2027-01-01"
    assert reponse.json()["statut"] == "ACTIVE"
    assert reponse.json()["versions"][0]["estReference"] is True
    version = db_session.query(VersionDocument).filter_by(convention_id=convention.id).one()
    assert version.chemin_stockage.startswith(str(tmp_path))


def test_rg07_refuse_une_date_de_fin_non_posterieure_sans_deposer_le_pdf(
    client_api, db_session, jeu, monkeypatch, tmp_path
):
    monkeypatch.setattr(routes_conventions, "DOSSIER_PDF", str(tmp_path))
    convention = jeu["creer_convention"](
        statut="A_RENOUVELER", fin=date(2026, 1, 1), effet=date(2025, 1, 1), duree=12
    )
    connecter_gestionnaire(client_api, jeu["utilisateurs"]["gestionnaire"])

    reponse = client_api.post(
        f"/api/conventions/{convention.id}/avenants",
        data={"nouvelleDateFin": "2026-01-01"},
        files={"pdf": ("avenant.pdf", b"%PDF-1.4 avenant fictif", "application/pdf")},
    )

    assert reponse.status_code == 422
    assert reponse.json()["code"] == "RG-07"
    db_session.refresh(convention)
    assert convention.date_fin == date(2026, 1, 1)
    assert db_session.query(VersionDocument).filter_by(convention_id=convention.id).count() == 0
