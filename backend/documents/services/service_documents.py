"""Gestion des versions documentaires et de leur version de référence."""

import json
from datetime import date
from pathlib import Path

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from backend.commun.erreurs import ErreurMetier
from backend.comptes.modeles.journal_modification import JournalModification
from backend.comptes.modeles.utilisateur import Utilisateur
from backend.conventions.modeles.convention import Convention
from backend.documents.depots import stockage_pdf
from backend.documents.modeles.version_document import VersionDocument


def deposer(
    session: Session,
    convention_id: int,
    utilisateur: Utilisateur,
    nom_fichier: str,
    contenu: bytes,
    dossier: str,
    *,
    committer: bool = True,
) -> VersionDocument:
    if session.get(Convention, convention_id) is None:
        raise ErreurMetier(404, "INTROUVABLE", "Convention introuvable.")
    try:
        stockage_pdf.valider_pdf(nom_fichier, contenu)
    except ValueError as erreur:
        raise ErreurMetier(422, "PDF_INVALIDE", str(erreur), ["pdf"]) from erreur
    except OverflowError as erreur:
        raise ErreurMetier(413, "FICHIER_TROP_VOLUMINEUX", str(erreur), ["pdf"]) from erreur
    dernier = (
        session.scalar(
            select(func.max(VersionDocument.numero)).where(
                VersionDocument.convention_id == convention_id
            )
        )
        or 0
    )
    chemin = stockage_pdf.stocker(dossier, contenu)
    version = VersionDocument(
        convention_id=convention_id,
        numero=dernier + 1,
        nom_fichier=Path(nom_fichier).name,
        chemin_stockage=chemin,
        date_depot=date.today(),
        est_reference=dernier == 0,
        deposant_id=utilisateur.id,
    )
    try:
        session.add(version)
        session.flush()
        session.add(
            JournalModification(
                utilisateur_id=utilisateur.id,
                entite="version_document",
                entite_id=version.id,
                action="DEPOT",
                details=json.dumps({"conventionId": convention_id, "numero": version.numero}),
            )
        )
        if committer:
            session.commit()
            session.refresh(version)
    except Exception:
        session.rollback()
        stockage_pdf.supprimer(chemin)
        raise
    return version


def designer_reference(
    session: Session, convention_id: int, numero: int, utilisateur: Utilisateur
) -> VersionDocument:
    versions = list(
        session.scalars(
            select(VersionDocument).where(VersionDocument.convention_id == convention_id)
        )
    )
    cible = next((v for v in versions if v.numero == numero), None)
    if cible is None:
        raise ErreurMetier(404, "INTROUVABLE", "Version documentaire introuvable.")
    for version in versions:
        version.est_reference = version.id == cible.id
    session.add(
        JournalModification(
            utilisateur_id=utilisateur.id,
            entite="version_document",
            entite_id=cible.id,
            action="REFERENCE_MODIFIEE",
            details=json.dumps({"numero": numero}),
        )
    )
    session.commit()
    session.refresh(cible)
    return cible


def lire_version(session: Session, convention_id: int, numero: int) -> VersionDocument:
    version = session.scalar(
        select(VersionDocument).where(
            VersionDocument.convention_id == convention_id,
            VersionDocument.numero == numero,
        )
    )
    if version is None:
        raise ErreurMetier(404, "INTROUVABLE", "Version documentaire introuvable.")
    return version
