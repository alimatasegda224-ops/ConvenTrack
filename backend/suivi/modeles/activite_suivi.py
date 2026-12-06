from datetime import date
from typing import TYPE_CHECKING

from sqlalchemy import Date, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

if TYPE_CHECKING:
    from backend.conventions.modeles.convention import Convention

from backend.commun.base_de_donnees import Base


class ActiviteSuivi(Base):
    __tablename__ = "activite_suivi"

    id: Mapped[int] = mapped_column(primary_key=True)
    convention_id: Mapped[int] = mapped_column(
        ForeignKey("convention.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    type: Mapped[str] = mapped_column(String(30), nullable=False)
    date_activite: Mapped[date] = mapped_column(Date, nullable=False, index=True)
    description: Mapped[str | None] = mapped_column(Text)
    nb_beneficiaires: Mapped[int] = mapped_column(Integer, nullable=False, default=0)

    convention: Mapped["Convention"] = relationship(back_populates="activites")
