"""Routes de consultation, création et export du registre des conventions."""

import csv
import io
import json
from datetime import date

from fastapi import APIRouter, Depends, File, Form, Query, UploadFile, status
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from backend.commun.base_de_donnees import obtenir_session
from backend.commun.erreurs import ErreurMetier
from backend.commun.securite import autoriser
from backend.commun.serialisation import convention_json
from backend.comptes.modeles.journal_modification import JournalModification
from backend.comptes.modeles.utilisateur import Utilisateur
from backend.config.parametres import DOSSIER_PDF
from backend.conventions.modeles.schemas import (
    ConfidentialiteEntree,
    ConventionEntree,
    ConventionModificationEntree,
    StatutConventionEntree,
)
from backend.conventions.services import service_conventions, service_cycle_vie, service_extraction
from backend.documents.depots import stockage_pdf
from backend.documents.services import service_documents

router = APIRouter(prefix="/api/conventions", tags=["conventions"])


@router.get("")
def lister_conventions(
    q: str | None = None,
    statut: str | None = None,
    type: str | None = None,
    pays: str | None = None,
    page: int = Query(1, ge=1),
    session: Session = Depends(obtenir_session),
    utilisateur: Utilisateur = Depends(autoriser("GESTIONNAIRE", "RESPONSABLE_SUIVI", "JURISTE")),
) -> dict:
    return service_conventions.lister(session, utilisateur, q, statut, type, pays, page)


@router.get("/export")
def exporter_conventions(
    q: str | None = None,
    statut: str | None = None,
    type: str | None = None,
    pays: str | None = None,
    session: Session = Depends(obtenir_session),
    utilisateur: Utilisateur = Depends(autoriser("GESTIONNAIRE", "RESPONSABLE_SUIVI", "JURISTE")),
) -> StreamingResponse:
    conventions = service_conventions.filtrer(session, utilisateur, q, statut, type, pays)
    flux = io.StringIO(newline="")
    ecrivain = csv.writer(flux, delimiter=";")
    ecrivain.writerow(["Référence", "Intitulé", "Partenaire(s)", "Type", "Statut", "Date de fin"])
    for convention in conventions:
        ecrivain.writerow(
            [
                convention.reference,
                convention.intitule,
                " / ".join(lien.partenaire.nom for lien in convention.partenaires_lies),
                convention.type_convention.libelle,
                convention.statut,
                convention.date_fin.isoformat(),
            ]
        )
    contenu = "\ufeff" + flux.getvalue()
    return StreamingResponse(
        iter([contenu]),
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": "attachment; filename=conventions.csv"},
    )


@router.get("/{convention_id}")
def lire_convention(
    convention_id: int,
    session: Session = Depends(obtenir_session),
    utilisateur: Utilisateur = Depends(autoriser("GESTIONNAIRE", "RESPONSABLE_SUIVI", "JURISTE")),
) -> dict:
    convention = service_conventions.lire(session, utilisateur, convention_id)
    return convention_json(convention, inclure_versions=True)


@router.put("/{convention_id}")
def modifier_convention(
    convention_id: int,
    donnees: ConventionModificationEntree,
    session: Session = Depends(obtenir_session),
    utilisateur: Utilisateur = Depends(autoriser("GESTIONNAIRE")),
) -> dict:
    convention = service_conventions.modifier(session, utilisateur, convention_id, donnees)
    return convention_json(convention, inclure_versions=True)


@router.post("", status_code=status.HTTP_201_CREATED)
def creer_convention(
    donnees: ConventionEntree,
    session: Session = Depends(obtenir_session),
    utilisateur: Utilisateur = Depends(autoriser("GESTIONNAIRE")),
) -> dict:
    convention = service_conventions.creer(session, utilisateur, donnees)
    return convention_json(convention, inclure_versions=True)


@router.post("/extraction")
async def extraire_metadonnees(
    pdf: UploadFile = File(...),
    utilisateur: Utilisateur = Depends(autoriser("GESTIONNAIRE")),
) -> dict:
    contenu = await pdf.read(10 * 1024 * 1024 + 1)
    if len(contenu) > 10 * 1024 * 1024:
        raise ErreurMetier(
            413, "FICHIER_TROP_VOLUMINEUX", "Le PDF dépasse la taille maximale de 10 Mo.", ["pdf"]
        )
    try:
        # Le modèle local calcule une à deux minutes : hors de la boucle, l'API reste disponible.
        return await run_in_threadpool(service_extraction.extraire, contenu)
    except service_extraction.TexteNonLisible as erreur:
        raise ErreurMetier(
            422, "TEXTE_NON_LISIBLE", "Texte non lisible : saisie manuelle"
        ) from erreur
    except service_extraction.PdfInvalide as erreur:
        raise ErreurMetier(
            422, "PDF_INVALIDE", "Le fichier n’est pas un PDF lisible.", ["pdf"]
        ) from erreur
    except RuntimeError as erreur:
        raise ErreurMetier(
            503, "IA_INDISPONIBLE", "Le composant PDF local est indisponible."
        ) from erreur


@router.patch("/{convention_id}/statut")
def changer_statut(
    convention_id: int,
    donnees: StatutConventionEntree,
    session: Session = Depends(obtenir_session),
    utilisateur: Utilisateur = Depends(autoriser("GESTIONNAIRE")),
) -> dict:
    convention = service_cycle_vie.changer_statut(
        session, convention_id, utilisateur, donnees.statut
    )
    return convention_json(convention, inclure_versions=True)


@router.patch("/{convention_id}/confidentialite")
def modifier_confidentialite(
    convention_id: int,
    donnees: ConfidentialiteEntree,
    session: Session = Depends(obtenir_session),
    utilisateur: Utilisateur = Depends(autoriser("GESTIONNAIRE")),
) -> dict:
    convention = service_cycle_vie.modifier_confidentialite(
        session,
        convention_id,
        utilisateur,
        donnees.confidentielle,
    )
    return convention_json(convention, inclure_versions=True)


@router.post("/{convention_id}/avenants")
async def enregistrer_avenant(
    convention_id: int,
    nouvelle_date_fin: date = Form(alias="nouvelleDateFin"),
    pdf: UploadFile = File(...),
    session: Session = Depends(obtenir_session),
    utilisateur: Utilisateur = Depends(autoriser("GESTIONNAIRE")),
) -> dict:
    convention = service_conventions.lire(session, utilisateur, convention_id)
    if nouvelle_date_fin <= convention.date_fin:
        raise ErreurMetier(
            422,
            "RG-07",
            "La nouvelle date de fin doit être postérieure à la date de fin actuelle.",
            ["nouvelleDateFin"],
        )
    contenu = await pdf.read(10 * 1024 * 1024 + 1)
    version = service_documents.deposer(
        session,
        convention_id,
        utilisateur,
        pdf.filename or "avenant.pdf",
        contenu,
        DOSSIER_PDF,
        committer=False,
    )
    ancienne_date_fin = convention.date_fin
    convention.date_fin = nouvelle_date_fin
    convention.statut = "ACTIVE"
    session.add(
        JournalModification(
            utilisateur_id=utilisateur.id,
            entite="convention",
            entite_id=convention.id,
            action="AVENANT",
            details=json.dumps(
                {
                    "ancienneDateFin": ancienne_date_fin.isoformat(),
                    "nouvelleDateFin": nouvelle_date_fin.isoformat(),
                }
            ),
        )
    )
    try:
        session.commit()
        session.refresh(convention)
    except Exception:
        session.rollback()
        stockage_pdf.supprimer(version.chemin_stockage)
        raise
    return convention_json(convention, inclure_versions=True)
