"""Routes : /api/auth/connexion, /api/auth/deconnexion, /api/utilisateurs,
/api/conventions/{id}/historique.

Module comptes (US-01, US-02, US-19) · responsable : PODA S. R. Jordy.
"""
from fastapi import APIRouter

router = APIRouter(prefix="/api", tags=["comptes"])

# Les routes seront ajoutées story par story (voir le contrat d'API, L2 partie 4.1).
