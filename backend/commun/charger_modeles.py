"""Importe tous les modèles pour enregistrer leurs tables dans Base.metadata."""

from backend.comptes.modeles.journal_modification import JournalModification
from backend.comptes.modeles.profil import Profil
from backend.comptes.modeles.utilisateur import Utilisateur
from backend.conventions.modeles.convention import Convention
from backend.conventions.modeles.convention_partenaire import ConventionPartenaire
from backend.conventions.modeles.type_convention import TypeConvention
from backend.documents.modeles.version_document import VersionDocument
from backend.echeances.modeles.alerte import Alerte
from backend.echeances.modeles.notification_envoyee import NotificationEnvoyee
from backend.echeances.modeles.parametre import Parametre
from backend.partenaires.modeles.partenaire import Partenaire
from backend.suivi.modeles.activite_suivi import ActiviteSuivi
from backend.suivi.modeles.engagement import Engagement

__all__ = [
    "ActiviteSuivi",
    "Alerte",
    "Convention",
    "ConventionPartenaire",
    "Engagement",
    "JournalModification",
    "Parametre",
    "NotificationEnvoyee",
    "Partenaire",
    "Profil",
    "Utilisateur",
    "VersionDocument",
    "TypeConvention",
]
