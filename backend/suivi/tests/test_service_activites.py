"""Enregistrement d'activités agrégées sans informations nominatives."""

from datetime import date

import pytest
from pydantic import ValidationError

from backend.commun.erreurs import ErreurMetier
from backend.suivi.modeles.schemas import ActiviteEntree
from backend.suivi.services.service_activites import creer, lister


def test_activite_est_associee_a_la_convention_et_triee(db_session, jeu):
    convention = jeu["creer_convention"]()
    donnees = ActiviteEntree.model_validate(
        {
            "type": "STAGE",
            "dateActivite": "2026-05-01",
            "description": "Stages réalisés",
            "nbBeneficiaires": 4,
        }
    )
    activite = creer(db_session, convention.id, jeu["utilisateurs"]["responsable"], donnees)
    assert activite.convention_id == convention.id
    assert activite.nb_beneficiaires == 4
    assert (
        lister(db_session, convention.id, jeu["utilisateurs"]["responsable"])[0].id == activite.id
    )


def test_activite_refusee_a_un_autre_responsable(db_session, jeu):
    convention = jeu["creer_convention"]()
    donnees = ActiviteEntree.model_validate(
        {"type": "MOBILITE", "dateActivite": date.today(), "nbBeneficiaires": 1}
    )
    with pytest.raises(ErreurMetier) as erreur:
        creer(db_session, convention.id, jeu["utilisateurs"]["autre_responsable"], donnees)
    assert erreur.value.code == "RG-09"


def test_nombre_de_beneficiaires_ne_peut_pas_etre_negatif():
    with pytest.raises(ValidationError):
        ActiviteEntree.model_validate(
            {"type": "PROJET", "dateActivite": "2026-01-01", "nbBeneficiaires": -1}
        )
