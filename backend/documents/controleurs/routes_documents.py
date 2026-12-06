"""Dépôt, désignation et téléchargement contrôlé des PDF."""

from pathlib import Path

from fastapi import APIRouter, Depends, File, UploadFile, status
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from backend.commun.base_de_donnees import obtenir_session
from backend.commun.erreurs import ErreurMetier
from backend.commun.securite import autoriser
from backend.commun.visibilite import peut_voir_convention
from backend.comptes.modeles.utilisateur import Utilisateur
from backend.config.parametres import DOSSIER_PDF
from backend.conventions.modeles.convention import Convention
from backend.documents.services import service_documents

router = APIRouter(prefix="/api/conventions", tags=["documents"])


@router.post("/{convention_id}/documents", status_code=status.HTTP_201_CREATED)
async def deposer_document(
    convention_id: int,
    pdf: UploadFile = File(...),
    session: Session = Depends(obtenir_session),
    utilisateur: Utilisateur = Depends(autoriser("GESTIONNAIRE")),
) -> dict:
    contenu = await pdf.read(10 * 1024 * 1024 + 1)
    version = service_documents.deposer(
        session, convention_id, utilisateur, pdf.filename or "document.pdf", contenu, DOSSIER_PDF
    )
    return {
        "numero": version.numero,
        "nomFichier": version.nom_fichier,
        "dateDepot": version.date_depot.isoformat(),
        "estReference": version.est_reference,
    }


@router.patch("/{convention_id}/documents/{numero}", status_code=204)
def designer_reference(
    convention_id: int,
    numero: int,
    session: Session = Depends(obtenir_session),
    utilisateur: Utilisateur = Depends(autoriser("GESTIONNAIRE")),
) -> None:
    if session.get(Convention, convention_id) is None:
        raise ErreurMetier(404, "INTROUVABLE", "Convention introuvable.")
    service_documents.designer_reference(session, convention_id, numero, utilisateur)


@router.get("/{convention_id}/documents/{numero}")
def telecharger_document(
    convention_id: int,
    numero: int,
    session: Session = Depends(obtenir_session),
    utilisateur: Utilisateur = Depends(autoriser("GESTIONNAIRE", "RESPONSABLE_SUIVI", "JURISTE")),
) -> FileResponse:
    convention = session.get(Convention, convention_id)
    if convention is None or not peut_voir_convention(convention, utilisateur):
        raise ErreurMetier(404, "INTROUVABLE", "Document introuvable.")
    version = service_documents.lire_version(session, convention_id, numero)
    if not Path(version.chemin_stockage).is_file():
        raise ErreurMetier(404, "FICHIER_ABSENT", "Le fichier PDF n’est plus disponible.")
    return FileResponse(
        version.chemin_stockage, media_type="application/pdf", filename=version.nom_fichier
    )
