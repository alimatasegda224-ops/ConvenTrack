"""Routes : POST /api/conventions/{id}/documents, GET /api/conventions/{id}/documents/{n}.

Module documents (US-05) · responsable : PODA S. R. Jordy.
"""
from fastapi import APIRouter

router = APIRouter(prefix="/api/conventions", tags=["documents"])

# Les routes seront ajoutées story par story (voir le contrat d'API, L2 partie 4.1).
