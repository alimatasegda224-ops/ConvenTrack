"""Routes : GET/POST/PUT /api/conventions, /export, /extraction, /{id}/statut,
/{id}/confidentialite, /{id}/avenants.

Module conventions (US-04, US-06, US-07, US-11, US-13, US-15) · responsable : NIKIEMA K. S. Aaron.
"""
from fastapi import APIRouter

router = APIRouter(prefix="/api/conventions", tags=["conventions"])

# Les routes seront ajoutées story par story (voir le contrat d'API, L2 partie 4.1).
