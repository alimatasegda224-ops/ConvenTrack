"""Fixtures SQLite isolées pour les tests métier backend."""

import os
from collections.abc import Generator
from datetime import date

import pytest

# Les tests ne chargent jamais le modèle d'IA local, même si le .env du poste le configure.
os.environ["CHEMIN_MODELE_IA"] = ""
from sqlalchemy import create_engine, event
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from backend.commun.base_de_donnees import Base
from backend.commun.charger_modeles import (  # noqa: F401
    ActiviteSuivi,
    Alerte,
    Convention,
    ConventionPartenaire,
    Engagement,
    JournalModification,
    Parametre,
    Partenaire,
    Profil,
    TypeConvention,
    Utilisateur,
    VersionDocument,
)
from backend.commun.securite import hacher_mot_de_passe


@pytest.fixture
def db_session() -> Generator[Session, None, None]:
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )

    @event.listens_for(engine, "connect")
    def activer_cles_etrangeres(dbapi_connection, _connection_record) -> None:
        curseur = dbapi_connection.cursor()
        curseur.execute("PRAGMA foreign_keys=ON")
        curseur.close()

    Base.metadata.create_all(engine)
    with Session(engine, expire_on_commit=False) as session:
        yield session
    Base.metadata.drop_all(engine)
    engine.dispose()


@pytest.fixture
def jeu(db_session: Session) -> dict:
    profils = {
        code: Profil(code=code)
        for code in (
            "GESTIONNAIRE",
            "RESPONSABLE_SUIVI",
            "JURISTE",
            "DIRECTION",
            "ADMINISTRATEUR",
        )
    }
    db_session.add_all(profils.values())
    db_session.flush()
    hash_demo = hacher_mot_de_passe("motdepasse-test")
    utilisateurs = {
        "gestionnaire": Utilisateur(
            identifiant="gestionnaire",
            courriel="gestionnaire@example.test",
            nom="Gestionnaire",
            prenom="Anne",
            mot_de_passe_hash=hash_demo,
            profil_id=profils["GESTIONNAIRE"].id,
        ),
        "responsable": Utilisateur(
            identifiant="responsable",
            courriel="responsable@example.test",
            nom="Responsable",
            prenom="Issa",
            mot_de_passe_hash=hash_demo,
            profil_id=profils["RESPONSABLE_SUIVI"].id,
        ),
        "autre_responsable": Utilisateur(
            identifiant="responsable2",
            courriel="responsable2@example.test",
            nom="Autre",
            prenom="Fatou",
            mot_de_passe_hash=hash_demo,
            profil_id=profils["RESPONSABLE_SUIVI"].id,
        ),
        "juriste": Utilisateur(
            identifiant="juriste",
            courriel="juriste@example.test",
            nom="Juriste",
            prenom="Paul",
            mot_de_passe_hash=hash_demo,
            profil_id=profils["JURISTE"].id,
        ),
        "admin": Utilisateur(
            identifiant="admin",
            courriel="admin@example.test",
            nom="Admin",
            prenom="Ali",
            mot_de_passe_hash=hash_demo,
            profil_id=profils["ADMINISTRATEUR"].id,
        ),
    }
    db_session.add_all(utilisateurs.values())
    type_convention = TypeConvention(libelle="Stage")
    partenaires = [
        Partenaire(
            nom="Université Alpha", sigle="UA", type_organisation="Université", pays="Burkina Faso"
        ),
        Partenaire(nom="Institut Beta", sigle="IB", type_organisation="ONG", pays="Burkina Faso"),
    ]
    db_session.add_all([type_convention, *partenaires])
    db_session.flush()

    def creer_convention(
        reference: str = "CONV-TEST-001",
        statut: str = "ACTIVE",
        confidentielle: bool = False,
        tacite: bool = False,
        effet: date = date(2025, 1, 1),
        fin: date = date(2030, 1, 1),
        responsable: str = "responsable",
        duree: int = 60,
        partenaires_lies: list[Partenaire] | None = None,
    ) -> Convention:
        convention = Convention(
            reference=reference,
            intitule=f"Convention {reference}",
            type_id=type_convention.id,
            date_effet=effet,
            date_fin=fin,
            duree_mois=duree,
            tacite_reconduction=tacite,
            statut=statut,
            confidentielle=confidentielle,
            responsable_suivi_id=utilisateurs[responsable].id,
        )
        db_session.add(convention)
        db_session.flush()
        for partenaire in partenaires_lies or [partenaires[0]]:
            db_session.add(
                ConventionPartenaire(convention_id=convention.id, partenaire_id=partenaire.id)
            )
        db_session.flush()
        return convention

    db_session.flush()
    return {
        "profils": profils,
        "utilisateurs": utilisateurs,
        "type": type_convention,
        "partenaires": partenaires,
        "creer_convention": creer_convention,
    }
