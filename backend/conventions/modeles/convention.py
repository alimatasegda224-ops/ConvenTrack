from datetime import date, datetime
from typing import TYPE_CHECKING

from sqlalchemy import Boolean, Date, DateTime, ForeignKey, Integer, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

if TYPE_CHECKING:
    from backend.comptes.modeles.utilisateur import Utilisateur
    from backend.conventions.modeles.convention_partenaire import ConventionPartenaire
    from backend.conventions.modeles.type_convention import TypeConvention
    from backend.documents.modeles.version_document import VersionDocument
    from backend.suivi.modeles.activite_suivi import ActiviteSuivi
    from backend.suivi.modeles.engagement import Engagement

from backend.commun.base_de_donnees import Base


class Convention(Base):
    __tablename__ = "convention"

    id: Mapped[int] = mapped_column(primary_key=True)
    reference: Mapped[str] = mapped_column(String(80), unique=True, nullable=False, index=True)
    intitule: Mapped[str] = mapped_column(String(255), nullable=False)
    objet: Mapped[str | None] = mapped_column(Text)
    type_id: Mapped[int] = mapped_column(
        ForeignKey("type_convention.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    date_signature: Mapped[date | None] = mapped_column(Date)
    date_effet: Mapped[date] = mapped_column(Date, nullable=False)
    duree_mois: Mapped[int | None] = mapped_column(Integer)
    date_fin: Mapped[date] = mapped_column(Date, nullable=False, index=True)
    tacite_reconduction: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    statut: Mapped[str] = mapped_column(String(30), nullable=False, default="BROUILLON", index=True)
    confidentielle: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    responsable_suivi_id: Mapped[int] = mapped_column(
        ForeignKey("utilisateur.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    convention_origine_id: Mapped[int | None] = mapped_column(
        ForeignKey("convention.id", ondelete="RESTRICT")
    )
    cree_le: Mapped[datetime] = mapped_column(DateTime, server_default=func.now(), nullable=False)
    modifie_le: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), onupdate=func.now(), nullable=False
    )

    type_convention: Mapped["TypeConvention"] = relationship(back_populates="conventions")
    responsable_suivi: Mapped["Utilisateur"] = relationship(foreign_keys=[responsable_suivi_id])
    origine: Mapped["Convention | None"] = relationship(
        remote_side=[id], foreign_keys=[convention_origine_id]
    )
    partenaires_lies: Mapped[list["ConventionPartenaire"]] = relationship(
        back_populates="convention"
    )

    versions: Mapped[list["VersionDocument"]] = relationship(back_populates="convention")
    engagements: Mapped[list["Engagement"]] = relationship(back_populates="convention")
    activites: Mapped[list["ActiviteSuivi"]] = relationship(back_populates="convention")

    @property
    def partenaires(self):
        return [lien.partenaire for lien in self.partenaires_lies]
