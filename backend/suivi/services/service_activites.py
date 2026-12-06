"""Gestion des activités réalisées sans données personnelles de bénéficiaires."""

import json

from sqlalchemy import select
from sqlalchemy.orm import Session

from backend.commun.erreurs import ErreurMetier
from backend.commun.visibilite import peut_voir_convention
from backend.comptes.modeles.journal_modification import JournalModification
from backend.comptes.modeles.utilisateur import Utilisateur
from backend.conventions.modeles.convention import Convention
from backend.suivi.modeles.activite_suivi import ActiviteSuivi
from backend.suivi.modeles.schemas import ActiviteEntree


def lister(session: Session, convention_id: int, utilisateur: Utilisateur) -> list[ActiviteSuivi]:
    convention = session.get(Convention, convention_id)
    if convention is None:
        raise ErreurMetier(404, "INTROUVABLE", "Convention introuvable.")
    if not peut_voir_convention(convention, utilisateur):
        raise ErreurMetier(403, "RG-09", "Cette convention n’est pas sous votre suivi.")
    return list(
        session.scalars(
            select(ActiviteSuivi)
            .where(ActiviteSuivi.convention_id == convention_id)
            .order_by(ActiviteSuivi.date_activite.desc())
        ).all()
    )


def creer(
    session: Session, convention_id: int, utilisateur: Utilisateur, donnees: ActiviteEntree
) -> ActiviteSuivi:
    convention = session.get(Convention, convention_id)
    if convention is None:
        raise ErreurMetier(404, "INTROUVABLE", "Convention introuvable.")
    if not peut_voir_convention(convention, utilisateur):
        raise ErreurMetier(403, "RG-09", "Cette convention n’est pas sous votre suivi.")
    if donnees.description is not None:
        donnees.description = donnees.description.strip() or None
    activite = ActiviteSuivi(convention_id=convention_id, **donnees.model_dump())
    session.add(activite)
    session.flush()
    session.add(
        JournalModification(
            utilisateur_id=utilisateur.id,
            entite="activite_suivi",
            entite_id=activite.id,
            action="CREATION",
            details=json.dumps({"conventionId": convention_id, "type": activite.type}),
        )
    )
    session.commit()
    session.refresh(activite)
    return activite
