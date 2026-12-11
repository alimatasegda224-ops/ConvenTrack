"""Historique d'audit en lecture seule."""

from backend.comptes.services.service_journal import historique_convention
from backend.conventions.services.service_cycle_vie import changer_statut


def test_historique_retourne_action_et_acteur(db_session, jeu):
    convention = jeu["creer_convention"](statut="ACTIVE")
    changer_statut(db_session, convention.id, jeu["utilisateurs"]["gestionnaire"], "RESILIEE")
    lignes = historique_convention(db_session, convention.id)
    assert len(lignes) == 1
    assert lignes[0]["action"] == "CHANGEMENT_STATUT"
    assert lignes[0]["utilisateur"]["id"] == jeu["utilisateurs"]["gestionnaire"].id
