"""Point d'entrée de l'API ConvenTrack (FastAPI).

Lancement en développement, depuis la racine du dépôt :
    uvicorn backend.main:app --reload
"""
from fastapi import FastAPI

from backend.comptes.controleurs.routes_comptes import router as router_comptes
from backend.partenaires.controleurs.routes_partenaires import router as router_partenaires
from backend.conventions.controleurs.routes_conventions import router as router_conventions
from backend.documents.controleurs.routes_documents import router as router_documents
from backend.echeances.controleurs.routes_echeances import router as router_echeances
from backend.suivi.controleurs.routes_suivi import router as router_suivi
from backend.indicateurs.controleurs.routes_indicateurs import router as router_indicateurs

app = FastAPI(title="ConvenTrack API", version="0.1.0")

app.include_router(router_comptes)
app.include_router(router_partenaires)
app.include_router(router_conventions)
app.include_router(router_documents)
app.include_router(router_echeances)
app.include_router(router_suivi)
app.include_router(router_indicateurs)


@app.get("/api/sante")
def sante() -> dict:
    """Vérifie que l'API répond (utilisé par la CI et le déploiement)."""
    return {"statut": "ok"}
