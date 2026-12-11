from datetime import date
from typing import TYPE_CHECKING

from sqlalchemy import Date, ForeignKey, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

if TYPE_CHECKING:
    from backend.conventions.modeles.convention import Convention

from backend.commun.base_de_donnees import Base


class Engagement(Base):
    __tablename__ = "engagement"

    id: Mapped[int] = mapped_column(primary_key=True)
    convention_id: Mapped[int] = mapped_column(
        ForeignKey("convention.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    partie_concernee: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    echeance: Mapped[date] = mapped_column(Date, nullable=False, index=True)
    statut: Mapped[str] = mapped_column(String(30), nullable=False, default="A_REALISER")

    convention: Mapped["Convention"] = relationship(back_populates="engagements")
