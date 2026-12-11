"""Routes de suivi des conventions, engagements et activités."""

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from backend.commun.base_de_donnees import obtenir_session
from backend.commun.securite import autoriser
from backend.comptes.modeles.utilisateur import Utilisateur
from backend.suivi.modeles.schemas import ActiviteEntree, EngagementEntree, EngagementRealiserEntree
from backend.suivi.services import service_activites, service_engagements

router = APIRouter(prefix="/api", tags=["suivi"])


def _engagement_json(e) -> dict:
    return {
        "id": e.id,
        "conventionId": e.convention_id,
        "partieConcernee": e.partie_concernee,
        "description": e.description,
        "echeance": e.echeance.isoformat(),
        "statut": e.statut,
    }


def _activite_json(a) -> dict:
    return {
        "id": a.id,
        "conventionId": a.convention_id,
        "type": a.type,
        "dateActivite": a.date_activite.isoformat(),
        "nbBeneficiaires": a.nb_beneficiaires,
        **({"description": a.description} if a.description else {}),
    }


@router.get("/suivi")
def lister_suivi(
    session: Session = Depends(obtenir_session),
    utilisateur: Utilisateur = Depends(autoriser("GESTIONNAIRE", "RESPONSABLE_SUIVI")),
) -> list[dict]:
    return service_engagements.lister(session, utilisateur)


@router.get("/conventions/{convention_id}/engagements")
def lister_engagements(
    convention_id: int,
    session: Session = Depends(obtenir_session),
    utilisateur: Utilisateur = Depends(autoriser("GESTIONNAIRE", "RESPONSABLE_SUIVI")),
) -> list[dict]:
    return [
        _engagement_json(e)
        for e in service_engagements.lister_pour_convention(session, convention_id, utilisateur)
    ]


@router.post("/conventions/{convention_id}/engagements", status_code=status.HTTP_201_CREATED)
def creer_engagement(
    convention_id: int,
    donnees: EngagementEntree,
    session: Session = Depends(obtenir_session),
    utilisateur: Utilisateur = Depends(autoriser("GESTIONNAIRE", "RESPONSABLE_SUIVI")),
) -> dict:
    return _engagement_json(service_engagements.creer(session, convention_id, utilisateur, donnees))


@router.patch("/conventions/{convention_id}/engagements")
def terminer_engagement(
    convention_id: int,
    corps: EngagementRealiserEntree,
    session: Session = Depends(obtenir_session),
    utilisateur: Utilisateur = Depends(autoriser("GESTIONNAIRE", "RESPONSABLE_SUIVI")),
) -> dict:
    return _engagement_json(
        service_engagements.marquer_realise(session, convention_id, utilisateur, corps.id)
    )


@router.get("/conventions/{convention_id}/activites")
def lister_activites(
    convention_id: int,
    session: Session = Depends(obtenir_session),
    utilisateur: Utilisateur = Depends(autoriser("GESTIONNAIRE", "RESPONSABLE_SUIVI")),
) -> list[dict]:
    return [
        _activite_json(a) for a in service_activites.lister(session, convention_id, utilisateur)
    ]


@router.post("/conventions/{convention_id}/activites", status_code=status.HTTP_201_CREATED)
def creer_activite(
    convention_id: int,
    donnees: ActiviteEntree,
    session: Session = Depends(obtenir_session),
    utilisateur: Utilisateur = Depends(autoriser("GESTIONNAIRE", "RESPONSABLE_SUIVI")),
) -> dict:
    return _activite_json(service_activites.creer(session, convention_id, utilisateur, donnees))
