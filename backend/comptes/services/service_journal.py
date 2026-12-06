"""Consultation en lecture seule du journal d’audit."""

from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from backend.commun.erreurs import ErreurMetier
from backend.comptes.modeles.journal_modification import JournalModification
from backend.comptes.modeles.utilisateur import Utilisateur
from backend.conventions.modeles.convention import Convention


def historique_convention(session: Session, convention_id: int) -> list[dict]:
    if session.get(Convention, convention_id) is None:
        raise ErreurMetier(404, "INTROUVABLE", "Convention introuvable.")
    lignes = session.execute(
        select(JournalModification, Utilisateur)
        .outerjoin(Utilisateur, JournalModification.utilisateur_id == Utilisateur.id)
        .where(
            JournalModification.entite == "convention",
            JournalModification.entite_id == convention_id,
        )
        .order_by(desc(JournalModification.cree_le))
    ).all()
    return [
        {
            "id": entree.id,
            "action": entree.action,
            "details": entree.details,
            "creeLe": entree.cree_le.isoformat(),
            "utilisateur": (
                {"id": acteur.id, "nom": acteur.nom, "prenom": acteur.prenom} if acteur else None
            ),
        }
        for entree, acteur in lignes
    ]


def historique_global(session: Session, entite: str | None = None, limite: int = 100) -> list[dict]:
    requete = select(JournalModification, Utilisateur).outerjoin(
        Utilisateur, JournalModification.utilisateur_id == Utilisateur.id
    )
    if entite:
        requete = requete.where(JournalModification.entite == entite)
    lignes = session.execute(
        requete.order_by(desc(JournalModification.cree_le), desc(JournalModification.id)).limit(
            limite
        )
    ).all()
    return [
        {
            "id": entree.id,
            "entite": entree.entite,
            "entiteId": entree.entite_id,
            "action": entree.action,
            "details": entree.details,
            "creeLe": entree.cree_le.isoformat(),
            "utilisateur": (
                {"id": acteur.id, "nom": acteur.nom, "prenom": acteur.prenom} if acteur else None
            ),
        }
        for entree, acteur in lignes
    ]
