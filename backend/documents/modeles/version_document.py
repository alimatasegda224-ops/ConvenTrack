from datetime import date
from typing import TYPE_CHECKING

from sqlalchemy import Boolean, Date, ForeignKey, Integer, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

if TYPE_CHECKING:
    from backend.conventions.modeles.convention import Convention

from backend.commun.base_de_donnees import Base


class VersionDocument(Base):
    __tablename__ = "version_document"
    __table_args__ = (UniqueConstraint("convention_id", "numero"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    convention_id: Mapped[int] = mapped_column(
        ForeignKey("convention.id", ondelete="RESTRICT"), nullable=False
    )
    numero: Mapped[int] = mapped_column(Integer, nullable=False)
    nom_fichier: Mapped[str] = mapped_column(String(255), nullable=False)
    chemin_stockage: Mapped[str] = mapped_column(String(500), unique=True, nullable=False)
    date_depot: Mapped[date] = mapped_column(Date, nullable=False)
    est_reference: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    deposant_id: Mapped[int] = mapped_column(
        ForeignKey("utilisateur.id", ondelete="RESTRICT"), nullable=False
    )

    convention: Mapped["Convention"] = relationship(back_populates="versions")
