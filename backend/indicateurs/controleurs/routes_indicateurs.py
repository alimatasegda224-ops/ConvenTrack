"""Route : GET /api/indicateurs.

Module indicateurs (US-10) · responsable : SEGDA R. A. Saadia.
"""
from fastapi import APIRouter

router = APIRouter(prefix="/api/indicateurs", tags=["indicateurs"])

# Les routes seront ajoutées story par story (voir le contrat d'API, L2 partie 4.1).
