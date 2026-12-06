"""Référentiel des types de convention."""

from typing import TYPE_CHECKING

from sqlalchemy import String
from sqlalchemy.orm import Mapped, mapped_column, relationship

if TYPE_CHECKING:
    from backend.conventions.modeles.convention import Convention

from backend.commun.base_de_donnees import Base


class TypeConvention(Base):
    __tablename__ = "type_convention"

    id: Mapped[int] = mapped_column(primary_key=True)
    libelle: Mapped[str] = mapped_column(String(80), unique=True, nullable=False)
    conventions: Mapped[list["Convention"]] = relationship(back_populates="type_convention")
