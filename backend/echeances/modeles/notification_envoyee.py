"""Journal des courriels d'échéance acceptés par le serveur SMTP."""

from datetime import date, datetime

from sqlalchemy import Date, DateTime, ForeignKey, Integer, String, UniqueConstraint, func
from sqlalchemy.orm import Mapped, mapped_column

from backend.commun.base_de_donnees import Base


class NotificationEnvoyee(Base):
    __tablename__ = "notification_envoyee"
    __table_args__ = (
        UniqueConstraint(
            "convention_id",
            "echeance",
            "destinataire_id",
            "palier_jours",
            name="uq_notification_echeance_palier",
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    convention_id: Mapped[int] = mapped_column(
        ForeignKey("convention.id", ondelete="RESTRICT"), nullable=False
    )
    echeance: Mapped[date] = mapped_column(Date, nullable=False)
    destinataire_id: Mapped[int] = mapped_column(
        ForeignKey("utilisateur.id", ondelete="RESTRICT"), nullable=False
    )
    palier_jours: Mapped[int] = mapped_column(Integer, nullable=False, server_default="60")
    courriel_destinataire: Mapped[str] = mapped_column(String(120), nullable=False)
    envoyee_le: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False
    )
