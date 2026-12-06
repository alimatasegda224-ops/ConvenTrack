"""Visibilité du suivi et calcul des retards (RG-09, RG-10)."""

from datetime import date, timedelta

import pytest
from pydantic import ValidationError

from backend.commun.erreurs import ErreurMetier
from backend.suivi.modeles.engagement import Engagement
from backend.suivi.modeles.schemas import EngagementEntree
from backend.suivi.services.service_engagements import lister_pour_convention, marquer_realise


def test_rg09_responsable_ne_peut_pas_lire_le_suivi_d_un_autre(db_session, jeu):
    convention = jeu["creer_convention"]()
    with pytest.raises(ErreurMetier) as erreur:
        lister_pour_convention(db_session, convention.id, jeu["utilisateurs"]["autre_responsable"])
    assert erreur.value.code == "RG-09"


def test_rg10_retard_calcule_et_engagement_realise_reste_realise(db_session, jeu):
    convention = jeu["creer_convention"]()
    passe = Engagement(
        convention_id=convention.id,
        partie_concernee="2iE",
        description="Rapport",
        echeance=date.today() - timedelta(days=1),
        statut="A_REALISER",
    )
    realise = Engagement(
        convention_id=convention.id,
        partie_concernee="Partenaire",
        description="Atelier",
        echeance=date.today() - timedelta(days=1),
        statut="REALISE",
    )
    db_session.add_all([passe, realise])
    db_session.flush()
    resultat = lister_pour_convention(db_session, convention.id, jeu["utilisateurs"]["responsable"])
    assert {engagement.id: engagement.statut for engagement in resultat} == {
        passe.id: "EN_RETARD",
        realise.id: "REALISE",
    }
    assert (
        marquer_realise(
            db_session, convention.id, jeu["utilisateurs"]["responsable"], passe.id
        ).statut
        == "REALISE"
    )


def test_engagement_valide_exige_partie_description_et_echeance():
    with pytest.raises(ValidationError):
        EngagementEntree.model_validate(
            {"partieConcernee": "", "description": "", "echeance": "2026-01-01"}
        )
