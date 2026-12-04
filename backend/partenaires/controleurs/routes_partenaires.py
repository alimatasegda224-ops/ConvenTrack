"""Routes : GET/POST /api/partenaires, GET /api/partenaires/{id}.

Module partenaires (US-03, US-16) · responsable : SEGDA R. A. Saadia.
"""
from fastapi import APIRouter

router = APIRouter(prefix="/api/partenaires", tags=["partenaires"])

# Les routes seront ajoutées story par story (voir le contrat d'API, L2 partie 4.1).
