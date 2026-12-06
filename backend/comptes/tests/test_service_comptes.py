"""Authentification, gestion et désactivation de comptes (US-01, US-02)."""

import pytest

from backend.commun.erreurs import ErreurMetier
from backend.comptes.modeles.schemas import UtilisateurEntree
from backend.comptes.services.service_comptes import (
    authentifier,
    changer_activation,
    creer_utilisateur,
)


def test_authentification_normalise_identifiant_et_refuse_mot_de_passe_incorrect(db_session, jeu):
    compte = authentifier(db_session, "  GESTIONNAIRE  ", "motdepasse-test")
    assert compte.id == jeu["utilisateurs"]["gestionnaire"].id
    with pytest.raises(ErreurMetier) as erreur:
        authentifier(db_session, "gestionnaire", "faux")
    assert erreur.value.statut == 401


def test_creation_compte_hache_mot_de_passe_et_journalise(db_session, jeu):
    donnees = UtilisateurEntree.model_validate(
        {
            "identifiant": "nouveau",
            "courriel": "nouveau@example.test",
            "nom": "Nouvelle",
            "prenom": "Nina",
            "motDePasse": "motdepasse-long",
            "profil": "JURISTE",
        }
    )
    compte = creer_utilisateur(db_session, jeu["utilisateurs"]["admin"], donnees)
    assert compte.profil.code == "JURISTE"
    assert compte.mot_de_passe_hash != "motdepasse-long"
    assert authentifier(db_session, "nouveau", "motdepasse-long").id == compte.id


def test_identifiant_duplique_est_refuse(db_session, jeu):
    donnees = UtilisateurEntree.model_validate(
        {
            "identifiant": " GESTIONNAIRE ",
            "courriel": "autre@example.test",
            "nom": "Autre",
            "prenom": "Compte",
            "motDePasse": "motdepasse-long",
            "profil": "JURISTE",
        }
    )
    with pytest.raises(ErreurMetier) as erreur:
        creer_utilisateur(db_session, jeu["utilisateurs"]["admin"], donnees)
    assert erreur.value.code == "IDENTIFIANT_EXISTANT"


def test_utilisateur_ne_peut_pas_desactiver_son_propre_compte(db_session, jeu):
    acteur = jeu["utilisateurs"]["admin"]
    with pytest.raises(ErreurMetier) as erreur:
        changer_activation(db_session, acteur, acteur.id, False)
    assert erreur.value.code == "COMPTE_COURANT"
