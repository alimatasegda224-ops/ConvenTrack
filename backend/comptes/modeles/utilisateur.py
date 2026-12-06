from typing import TYPE_CHECKING

from sqlalchemy import Boolean, ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

if TYPE_CHECKING:
    from backend.comptes.modeles.profil import Profil

from backend.commun.base_de_donnees import Base


class Utilisateur(Base):
    __tablename__ = "utilisateur"

    id: Mapped[int] = mapped_column(primary_key=True)
    identifiant: Mapped[str] = mapped_column(String(80), unique=True, index=True, nullable=False)
    courriel: Mapped[str] = mapped_column(String(120), unique=True, nullable=False)
    nom: Mapped[str] = mapped_column(String(120), nullable=False)
    prenom: Mapped[str] = mapped_column(String(120), nullable=False)
    mot_de_passe_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    actif: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    profil_id: Mapped[int] = mapped_column(
        ForeignKey("profil.id", ondelete="RESTRICT"), nullable=False
    )
    profil: Mapped["Profil"] = relationship(back_populates="utilisateurs")
