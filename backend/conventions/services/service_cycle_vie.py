"""Opérations de cycle de vie, confidentialité et journalisation."""

import json

from sqlalchemy.orm import Session

from backend.commun.erreurs import ErreurMetier
from backend.comptes.modeles.journal_modification import JournalModification
from backend.comptes.modeles.utilisateur import Utilisateur
from backend.conventions.modeles.convention import Convention
from backend.conventions.services.circuit_statuts import verifier_transition


def changer_statut(
    session: Session, convention_id: int, utilisateur: Utilisateur, statut: str
) -> Convention:
    convention = session.get(Convention, convention_id)
    if convention is None:
        raise ErreurMetier(404, "INTROUVABLE", "Convention introuvable.")
    ancien = convention.statut
    verifier_transition(ancien, statut)
    convention.statut = statut
    session.add(
        JournalModification(
            utilisateur_id=utilisateur.id,
            entite="convention",
            entite_id=convention.id,
            action="CHANGEMENT_STATUT",
            details=json.dumps({"ancien": ancien, "nouveau": statut}),
        )
    )
    session.commit()
    session.refresh(convention)
    return convention


def modifier_confidentialite(
    session: Session, convention_id: int, utilisateur: Utilisateur, confidentielle: bool
) -> Convention:
    convention = session.get(Convention, convention_id)
    if convention is None:
        raise ErreurMetier(404, "INTROUVABLE", "Convention introuvable.")
    ancienne = convention.confidentielle
    convention.confidentielle = confidentielle
    session.add(
        JournalModification(
            utilisateur_id=utilisateur.id,
            entite="convention",
            entite_id=convention.id,
            action="CONFIDENTIALITE_MODIFIEE",
            details=json.dumps({"ancienneValeur": ancienne, "nouvelleValeur": confidentielle}),
        )
    )
    session.commit()
    session.refresh(convention)
    return convention
