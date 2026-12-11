from typing import TYPE_CHECKING

from sqlalchemy import ForeignKey, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

if TYPE_CHECKING:
    from backend.conventions.modeles.convention import Convention
    from backend.partenaires.modeles.partenaire import Partenaire

from backend.commun.base_de_donnees import Base


class ConventionPartenaire(Base):
    __tablename__ = "convention_partenaire"
    __table_args__ = (UniqueConstraint("convention_id", "partenaire_id"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    convention_id: Mapped[int] = mapped_column(
        ForeignKey("convention.id", ondelete="RESTRICT"), nullable=False
    )
    partenaire_id: Mapped[int] = mapped_column(
        ForeignKey("partenaire.id", ondelete="RESTRICT"), nullable=False
    )
    convention: Mapped["Convention"] = relationship(back_populates="partenaires_lies")
    partenaire: Mapped["Partenaire"] = relationship(back_populates="conventions")
