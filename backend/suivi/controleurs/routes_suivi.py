"""Routes : /api/conventions/{id}/engagements, /api/conventions/{id}/activites.

Module suivi (US-12, US-14) · responsable : SEGDA R. A. Saadia.
"""
from fastapi import APIRouter

router = APIRouter(prefix="/api/conventions", tags=["suivi"])

# Les routes seront ajoutées story par story (voir le contrat d'API, L2 partie 4.1).
