"""Routes du registre des partenaires."""

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from backend.commun.base_de_donnees import obtenir_session
from backend.commun.securite import autoriser
from backend.commun.serialisation import convention_json, partenaire_json
from backend.commun.visibilite import peut_voir_convention
from backend.comptes.modeles.utilisateur import Utilisateur
from backend.conventions.modeles.convention_partenaire import ConventionPartenaire
from backend.partenaires.modeles.schemas import PartenaireEntree
from backend.partenaires.services import service_partenaires

router = APIRouter(prefix="/api/partenaires", tags=["partenaires"])
TAILLE_PAGE = 20


@router.get("")
def lister_partenaires(
    q: str | None = None,
    pays: str | None = None,
    tous: bool = False,
    page: int = Query(1, ge=1),
    session: Session = Depends(obtenir_session),
    utilisateur: Utilisateur = Depends(autoriser("GESTIONNAIRE", "RESPONSABLE_SUIVI", "JURISTE")),
) -> dict:
    resultats = service_partenaires.lister(session, q, pays)
    total = len(resultats)
    elements = resultats if tous else resultats[(page - 1) * TAILLE_PAGE : page * TAILLE_PAGE]
    return {"elements": [partenaire_json(p) for p in elements], "total": total, "page": page}


@router.post("", status_code=status.HTTP_201_CREATED)
def creer_partenaire(
    donnees: PartenaireEntree,
    session: Session = Depends(obtenir_session),
    utilisateur: Utilisateur = Depends(autoriser("GESTIONNAIRE")),
) -> dict:
    partenaire = service_partenaires.creer(session, utilisateur, donnees)
    return partenaire_json(partenaire)


@router.get("/{partenaire_id}")
def lire_partenaire(
    partenaire_id: int,
    session: Session = Depends(obtenir_session),
    utilisateur: Utilisateur = Depends(autoriser("GESTIONNAIRE", "RESPONSABLE_SUIVI", "JURISTE")),
) -> dict:
    partenaire = service_partenaires.lire(session, partenaire_id)
    liens = session.query(ConventionPartenaire).filter_by(partenaire_id=partenaire_id).all()
    conventions = [
        lien.convention for lien in liens if peut_voir_convention(lien.convention, utilisateur)
    ]
    conventions.sort(key=lambda c: c.reference)
    return {
        "partenaire": partenaire_json(partenaire),
        "conventions": [convention_json(c) for c in conventions],
    }
