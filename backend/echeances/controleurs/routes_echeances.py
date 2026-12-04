"""Routes : GET /api/alertes/echeances, GET/PUT /api/parametres/{cle}.

Module echeances (US-08, US-17) · responsable : NIKIEMA K. S. Aaron.
"""
from fastapi import APIRouter

router = APIRouter(prefix="/api", tags=["echeances"])

# Les routes seront ajoutées story par story (voir le contrat d'API, L2 partie 4.1).
