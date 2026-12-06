"""Transitions autorisées du cycle de vie d’une convention (RG-04)."""

from backend.commun.erreurs import ErreurMetier

TRANSITIONS = {
    "BROUILLON": {"EN_VALIDATION"},
    "EN_VALIDATION": {"BROUILLON", "ACTIVE"},
    "ACTIVE": {"RESILIEE"},
    "A_RENOUVELER": {"RESILIEE"},
    "EXPIREE": set(),
    "RESILIEE": set(),
}


def verifier_transition(actuel: str, prochain: str) -> None:
    if prochain not in TRANSITIONS.get(actuel, set()):
        raise ErreurMetier(
            422, "RG-04", f"Transition de statut interdite : {actuel} → {prochain}.", ["statut"]
        )
