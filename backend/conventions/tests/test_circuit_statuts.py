"""Transitions du cycle de vie des conventions (RG-03, RG-04)."""

import pytest

from backend.commun.erreurs import ErreurMetier
from backend.conventions.services.circuit_statuts import verifier_transition


@pytest.mark.parametrize(
    ("actuel", "prochain"),
    [("BROUILLON", "EN_VALIDATION"), ("EN_VALIDATION", "ACTIVE"), ("ACTIVE", "RESILIEE")],
)
def test_transitions_autorisees(actuel, prochain):
    verifier_transition(actuel, prochain)


@pytest.mark.parametrize(
    ("actuel", "prochain"),
    [("BROUILLON", "ACTIVE"), ("EXPIREE", "ACTIVE"), ("RESILIEE", "BROUILLON")],
)
def test_transitions_interdites(actuel, prochain):
    with pytest.raises(ErreurMetier) as erreur:
        verifier_transition(actuel, prochain)
    assert erreur.value.code == "RG-04"
