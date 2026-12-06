"""Gestion SQLAlchemy de la base ConvenTrack."""

from collections.abc import Generator

from sqlalchemy import create_engine, event
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from backend.config.parametres import DATABASE_URL


class Base(DeclarativeBase):
    """Classe de base des modèles SQLAlchemy."""


_connect_args = {"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}
engine = create_engine(DATABASE_URL, connect_args=_connect_args)
SessionLocal = sessionmaker(bind=engine, autoflush=True, expire_on_commit=False)


if DATABASE_URL.startswith("sqlite"):

    @event.listens_for(engine, "connect")
    def _activer_cles_etrangeres(dbapi_connection: object, connection_record: object) -> None:
        """SQLite désactive les clés étrangères par défaut ; on les active par connexion."""
        curseur = dbapi_connection.cursor()  # type: ignore[attr-defined]
        curseur.execute("PRAGMA foreign_keys=ON")
        curseur.close()


def obtenir_session() -> Generator[Session, None, None]:
    """Fournit une session à une requête puis la ferme systématiquement."""
    session = SessionLocal()
    try:
        yield session
    finally:
        session.close()
