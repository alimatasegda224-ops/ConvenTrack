"""Routes d’échéances et de configuration."""

import json

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from backend.commun.base_de_donnees import obtenir_session
from backend.commun.erreurs import ErreurMetier
from backend.commun.securite import autoriser
from backend.comptes.modeles.journal_modification import JournalModification
from backend.comptes.modeles.utilisateur import Utilisateur
from backend.config.parametres import parametres
from backend.echeances.modeles.parametre import Parametre
from backend.echeances.modeles.schemas import ParametreEntree
from backend.echeances.services.notificateurs.notificateur_courriel import NotificateurCourriel
from backend.echeances.services.service_echeances import lister_echeances

router = APIRouter(prefix="/api", tags=["echeances"])


@router.get("/alertes/echeances")
def echeances(
    session: Session = Depends(obtenir_session),
    utilisateur: Utilisateur = Depends(autoriser("GESTIONNAIRE")),
) -> dict:
    return lister_echeances(session)


@router.get("/parametres/{cle}")
def lire_parametre(
    cle: str,
    session: Session = Depends(obtenir_session),
    utilisateur: Utilisateur = Depends(autoriser("ADMINISTRATEUR")),
) -> dict:
    parametre = session.get(Parametre, cle)
    if parametre is None:
        raise ErreurMetier(404, "INTROUVABLE", "Paramètre introuvable.")
    return {"cle": parametre.cle, "valeur": parametre.valeur}


@router.get("/notifications/courriels/statut")
def statut_notifications_courriel(
    utilisateur: Utilisateur = Depends(autoriser("ADMINISTRATEUR")),
) -> dict:
    """Expose l'état fonctionnel du SMTP sans retourner d'adresse ni de secret."""
    return {
        "smtpConfigure": NotificateurCourriel(parametres).est_configure,
        "destinataireTestActif": bool(parametres.smtp_destinataire_test),
    }


@router.put("/parametres/{cle}")
def modifier_parametre(
    cle: str,
    donnees: ParametreEntree,
    session: Session = Depends(obtenir_session),
    utilisateur: Utilisateur = Depends(autoriser("ADMINISTRATEUR")),
) -> dict:
    parametre = session.get(Parametre, cle)
    if parametre is None:
        raise ErreurMetier(404, "INTROUVABLE", "Paramètre introuvable.")
    try:
        nombre = int(donnees.valeur)
    except ValueError as erreur:
        raise ErreurMetier(
            422, "PARAMETRE_INVALIDE", "Le délai doit être un nombre de jours.", ["valeur"]
        ) from erreur
    if cle == "delaiAlerteJours" and not 1 <= nombre <= 365:
        raise ErreurMetier(
            422,
            "PARAMETRE_INVALIDE",
            "Le délai doit être compris entre 1 et 365 jours.",
            ["valeur"],
        )
    ancienne = parametre.valeur
    parametre.valeur = str(nombre)
    session.add(
        JournalModification(
            utilisateur_id=utilisateur.id,
            entite="parametre",
            entite_id=0,
            action="MODIFICATION",
            details=json.dumps(
                {"cle": cle, "ancienneValeur": ancienne, "nouvelleValeur": parametre.valeur}
            ),
        )
    )
    session.commit()
    return {"cle": parametre.cle, "valeur": parametre.valeur}
