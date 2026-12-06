from typing import TYPE_CHECKING

from sqlalchemy import String
from sqlalchemy.orm import Mapped, mapped_column, relationship

if TYPE_CHECKING:
    from backend.comptes.modeles.utilisateur import Utilisateur

from backend.commun.base_de_donnees import Base


class Profil(Base):
    __tablename__ = "profil"

    id: Mapped[int] = mapped_column(primary_key=True)
    code: Mapped[str] = mapped_column(String(40), unique=True, nullable=False)
    utilisateurs: Mapped[list["Utilisateur"]] = relationship(back_populates="profil")
