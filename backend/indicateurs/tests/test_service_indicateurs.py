"""Agrégats du tableau de bord sans double comptage des partenaires d'un pays."""

from datetime import date

from backend.indicateurs.services.service_indicateurs import lire


def test_indicateurs_comptent_statuts_types_pays_et_partenaire(db_session, jeu):
    jeu["creer_convention"](
        reference="CONV-I1",
        statut="ACTIVE",
        effet=date(2025, 1, 1),
        fin=date(2030, 1, 1),
        partenaires_lies=jeu["partenaires"],
    )
    jeu["creer_convention"](
        reference="CONV-I2",
        statut="EXPIREE",
        effet=date(2020, 1, 1),
        fin=date(2021, 1, 1),
    )
    resultats = lire(db_session)
    assert resultats["parStatut"]["ACTIVE"] == 1
    assert resultats["parStatut"]["EXPIREE"] == 1
    assert resultats["parType"] == [{"libelle": "Stage", "nombre": 1}]
    assert {ligne["libelle"]: ligne["nombre"] for ligne in resultats["parPays"]} == {
        "Burkina Faso": 1
    }
    assert resultats["nbPartenaires"] == 2
