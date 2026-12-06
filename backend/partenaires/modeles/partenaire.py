from typing import TYPE_CHECKING

from sqlalchemy import String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

if TYPE_CHECKING:
    from backend.conventions.modeles.convention_partenaire import ConventionPartenaire

from backend.commun.base_de_donnees import Base


class Partenaire(Base):
    __tablename__ = "partenaire"

    id: Mapped[int] = mapped_column(primary_key=True)
    nom: Mapped[str] = mapped_column(String(200), nullable=False, index=True)
    sigle: Mapped[str | None] = mapped_column(String(40), index=True)
    type_organisation: Mapped[str] = mapped_column(String(80), nullable=False)
    pays: Mapped[str] = mapped_column(String(100), nullable=False, index=True)
    ville: Mapped[str | None] = mapped_column(String(120))
    site_web: Mapped[str | None] = mapped_column(String(255))
    contacts: Mapped[str | None] = mapped_column(Text)
    conventions: Mapped[list["ConventionPartenaire"]] = relationship(back_populates="partenaire")
