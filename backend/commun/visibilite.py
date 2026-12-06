"""Règles communes de visibilité des conventions."""

from backend.comptes.modeles.utilisateur import Utilisateur
from backend.conventions.modeles.convention import Convention


def peut_voir_convention(convention: Convention, utilisateur: Utilisateur) -> bool:
    profil = utilisateur.profil.code
    if profil == "GESTIONNAIRE":
        return True
    if profil == "RESPONSABLE_SUIVI":
        return convention.responsable_suivi_id == utilisateur.id
    return not convention.confidentielle
