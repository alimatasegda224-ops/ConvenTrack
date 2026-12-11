"""Gestion des alertes visibles dans le tableau de bord d'échéances."""

from sqlalchemy import select
from sqlalchemy.orm import Session

from backend.echeances.modeles.alerte import Alerte


class AlerteTableauDeBord:
    def __init__(self, session: Session) -> None:
        self.session = session

    def notifier(self, convention_id: int) -> None:
        """Crée une alerte ouverte si la convention n'en possède pas déjà une."""
        alerte = self.session.scalar(
            select(Alerte.id).where(
                Alerte.convention_id == convention_id,
                Alerte.type == "ECHEANCE_CONVENTION",
                Alerte.etat == "A_TRAITER",
            )
        )
        if alerte is None:
            self.session.add(
                Alerte(
                    convention_id=convention_id,
                    type="ECHEANCE_CONVENTION",
                    etat="A_TRAITER",
                )
            )

    def terminer(self, convention_id: int) -> None:
        alertes = self.session.scalars(
            select(Alerte).where(
                Alerte.convention_id == convention_id,
                Alerte.type == "ECHEANCE_CONVENTION",
                Alerte.etat == "A_TRAITER",
            )
        )
        for alerte in alertes:
            alerte.etat = "TERMINEE"
