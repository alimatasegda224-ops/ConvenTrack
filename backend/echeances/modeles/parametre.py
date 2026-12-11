from sqlalchemy import String
from sqlalchemy.orm import Mapped, mapped_column

from backend.commun.base_de_donnees import Base


class Parametre(Base):
    __tablename__ = "parametre"

    cle: Mapped[str] = mapped_column(String(80), primary_key=True)
    valeur: Mapped[str] = mapped_column(String(255), nullable=False)
