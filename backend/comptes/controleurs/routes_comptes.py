"""Authentification et consultation limitée des utilisateurs."""

from fastapi import APIRouter, Depends, Query, Response
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from backend.commun.base_de_donnees import obtenir_session
from backend.commun.erreurs import ErreurMetier
from backend.commun.securite import (
    autoriser,
    definir_cookie_session,
    effacer_cookie_session,
    obtenir_utilisateur_courant,
)
from backend.commun.serialisation import utilisateur_json
from backend.comptes.modeles.profil import Profil
from backend.comptes.modeles.schemas import (
    ActivationEntree,
    ConnexionEntree,
    UtilisateurEntree,
    UtilisateurModificationEntree,
)
from backend.comptes.modeles.utilisateur import Utilisateur
from backend.comptes.services.service_comptes import (
    authentifier,
    changer_activation,
    creer_utilisateur,
    lister_responsables,
    modifier_utilisateur,
)
from backend.comptes.services.service_journal import historique_convention, historique_global

router = APIRouter(prefix="/api", tags=["comptes"])


def utilisateur_administration_json(utilisateur: Utilisateur) -> dict:
    return {
        **utilisateur_json(utilisateur),
        "courriel": utilisateur.courriel,
        "actif": utilisateur.actif,
    }


@router.post("/auth/connexion")
def connexion(
    donnees: ConnexionEntree, reponse: Response, session: Session = Depends(obtenir_session)
) -> dict:
    utilisateur = authentifier(session, donnees.identifiant, donnees.mot_de_passe)
    definir_cookie_session(reponse, utilisateur.id)
    return utilisateur_json(utilisateur)


@router.post("/auth/deconnexion", status_code=204)
def deconnexion(reponse: Response) -> Response:
    effacer_cookie_session(reponse)
    reponse.status_code = 204
    return reponse


@router.get("/auth/session")
def session_courante(utilisateur: Utilisateur = Depends(obtenir_utilisateur_courant)) -> dict:
    return utilisateur_json(utilisateur)


@router.get("/utilisateurs")
def utilisateurs(
    profil: str | None = Query(default=None),
    session: Session = Depends(obtenir_session),
    utilisateur: Utilisateur = Depends(obtenir_utilisateur_courant),
) -> list[dict]:
    if utilisateur.profil.code not in {"GESTIONNAIRE", "ADMINISTRATEUR"}:
        raise ErreurMetier(403, "ACCES_REFUSE", "Accès refusé.")
    if profil == "RESPONSABLE_SUIVI":
        return [utilisateur_json(u) for u in lister_responsables(session)]
    if utilisateur.profil.code != "ADMINISTRATEUR":
        raise ErreurMetier(
            403, "ACCES_REFUSE", "Seul un administrateur peut consulter tous les comptes."
        )
    comptes = (
        session.query(Utilisateur)
        .options(joinedload(Utilisateur.profil))
        .order_by(Utilisateur.nom)
        .all()
    )
    return [utilisateur_administration_json(u) for u in comptes]


@router.get("/profils")
def profils(
    session: Session = Depends(obtenir_session),
    _acteur: Utilisateur = Depends(autoriser("ADMINISTRATEUR")),
) -> list[str]:
    return list(session.scalars(select(Profil.code).order_by(Profil.code)).all())


@router.post("/utilisateurs", status_code=201)
def creer_compte(
    donnees: UtilisateurEntree,
    session: Session = Depends(obtenir_session),
    acteur: Utilisateur = Depends(autoriser("ADMINISTRATEUR")),
) -> dict:
    return utilisateur_administration_json(creer_utilisateur(session, acteur, donnees))


@router.patch("/utilisateurs/{utilisateur_id}")
def modifier_compte(
    utilisateur_id: int,
    donnees: UtilisateurModificationEntree,
    session: Session = Depends(obtenir_session),
    acteur: Utilisateur = Depends(autoriser("ADMINISTRATEUR")),
) -> dict:
    return utilisateur_administration_json(
        modifier_utilisateur(session, acteur, utilisateur_id, donnees)
    )


@router.patch("/utilisateurs/{utilisateur_id}/actif")
def modifier_activation(
    utilisateur_id: int,
    donnees: ActivationEntree,
    session: Session = Depends(obtenir_session),
    acteur: Utilisateur = Depends(autoriser("ADMINISTRATEUR")),
) -> dict:
    return utilisateur_administration_json(
        changer_activation(session, acteur, utilisateur_id, donnees.actif)
    )


@router.get("/conventions/{convention_id}/historique")
def historique(
    convention_id: int,
    session: Session = Depends(obtenir_session),
    utilisateur: Utilisateur = Depends(autoriser("ADMINISTRATEUR")),
) -> list[dict]:
    return historique_convention(session, convention_id)


@router.get("/historique")
def historique_toutes_entites(
    entite: str | None = Query(default=None, min_length=1, max_length=80),
    limite: int = Query(default=100, ge=1, le=200),
    session: Session = Depends(obtenir_session),
    _acteur: Utilisateur = Depends(autoriser("ADMINISTRATEUR")),
) -> list[dict]:
    return historique_global(session, entite, limite)
