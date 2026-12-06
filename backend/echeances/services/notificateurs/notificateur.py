"""Types partagés par les sorties de notification d'échéance."""

from dataclasses import dataclass
from datetime import date
from typing import Protocol


@dataclass(frozen=True)
class NotificationEcheance:
    convention_id: int
    reference: str
    intitule: str
    date_echeance: date
    jours_restants: int
    destinataire_id: int
    courriel: str


class Notificateur(Protocol):
    def notifier(self, notification: NotificationEcheance) -> str | None: ...
