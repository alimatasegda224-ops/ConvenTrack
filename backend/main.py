"""Point d’entrée de l’API ConvenTrack."""

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from pathlib import Path

from alembic import command
from alembic.config import Config
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import select

from backend.commun.base_de_donnees import SessionLocal
from backend.commun.charger_modeles import Parametre, Profil, TypeConvention
from backend.commun.erreurs import installer_gestion_erreurs
from backend.comptes.controleurs.routes_comptes import router as router_comptes
from backend.config.parametres import DOSSIER_PDF
from backend.conventions.controleurs.routes_conventions import router as router_conventions
from backend.documents.controleurs.routes_documents import router as router_documents
from backend.echeances.controleurs.routes_echeances import router as router_echeances
from backend.indicateurs.controleurs.routes_indicateurs import router as router_indicateurs
from backend.partenaires.controleurs.routes_partenaires import router as router_partenaires
from backend.suivi.controleurs.routes_suivi import router as router_suivi


def initialiser_base() -> None:
    """Crée le schéma de développement et les seuls paramètres système requis."""
    configuration = Config(str(Path(__file__).resolve().parents[1] / "alembic.ini"))
    command.upgrade(configuration, "head")
    with SessionLocal.begin() as session:
        profils = ("GESTIONNAIRE", "RESPONSABLE_SUIVI", "JURISTE", "DIRECTION", "ADMINISTRATEUR")
        for code in profils:
            if session.scalar(select(Profil).where(Profil.code == code)) is None:
                session.add(Profil(code=code))
        if session.get(Parametre, "delaiAlerteJours") is None:
            session.add(Parametre(cle="delaiAlerteJours", valeur="60"))
        for libelle in ("Académique", "Formation", "Mobilité", "Recherche", "Stage"):
            if (
                session.scalar(select(TypeConvention).where(TypeConvention.libelle == libelle))
                is None
            ):
                session.add(TypeConvention(libelle=libelle))


@asynccontextmanager
async def cycle_vie(app: FastAPI) -> AsyncIterator[None]:
    initialiser_base()
    Path(DOSSIER_PDF).mkdir(parents=True, exist_ok=True)
    yield


app = FastAPI(title="ConvenTrack API", version="0.1.0", lifespan=cycle_vie)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
installer_gestion_erreurs(app)

app.include_router(router_comptes)
app.include_router(router_partenaires)
app.include_router(router_conventions)
app.include_router(router_documents)
app.include_router(router_echeances)
app.include_router(router_suivi)
app.include_router(router_indicateurs)


@app.get("/api/sante")
def sante() -> dict:
    return {"statut": "ok"}
