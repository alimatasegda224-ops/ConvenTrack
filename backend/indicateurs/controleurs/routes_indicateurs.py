"""Indicateurs direction et gestionnaire."""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from backend.commun.base_de_donnees import obtenir_session
from backend.commun.securite import autoriser
from backend.comptes.modeles.utilisateur import Utilisateur
from backend.indicateurs.services.service_indicateurs import lire

router = APIRouter(prefix="/api/indicateurs", tags=["indicateurs"])


@router.get("")
def indicateurs(
    session: Session = Depends(obtenir_session),
    utilisateur: Utilisateur = Depends(autoriser("GESTIONNAIRE", "DIRECTION")),
) -> dict:
    return lire(session)
