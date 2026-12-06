from datetime import datetime

from sqlalchemy import CheckConstraint, DateTime, ForeignKey, String, func
from sqlalchemy.orm import Mapped, mapped_column

from backend.commun.base_de_donnees import Base


class Alerte(Base):
    __tablename__ = "alerte"
    __table_args__ = (
        CheckConstraint(
            "(convention_id IS NOT NULL AND engagement_id IS NULL) OR "
            "(convention_id IS NULL AND engagement_id IS NOT NULL)",
            name="ck_alerte_une_cible",
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    convention_id: Mapped[int | None] = mapped_column(
        ForeignKey("convention.id", ondelete="RESTRICT")
    )
    engagement_id: Mapped[int | None] = mapped_column(
        ForeignKey("engagement.id", ondelete="RESTRICT")
    )
    type: Mapped[str] = mapped_column(String(40), nullable=False)
    etat: Mapped[str] = mapped_column(String(30), nullable=False, default="A_TRAITER")
    declenchee_le: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False
    )
