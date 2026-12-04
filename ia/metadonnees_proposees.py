"""Format de sortie du composant IA (L2 partie 7)."""
from dataclasses import dataclass, field
from datetime import date
from typing import Generic, Optional, TypeVar

T = TypeVar("T")


@dataclass
class ChampPropose(Generic[T]):
    """Une valeur proposée et l'extrait du texte d'où elle vient (au plus 120 caractères).

    Un champ vide (valeur None) vaut mieux qu'un champ faux : il se voit à la relecture.
    """

    valeur: Optional[T] = None
    extrait: Optional[str] = None


@dataclass
class MetadonneesProposees:
    """Les 6 champs clés de l'objectif O4, plus la référence si elle est trouvée."""

    date_signature: ChampPropose[date] = field(default_factory=ChampPropose)
    date_effet: ChampPropose[date] = field(default_factory=ChampPropose)
    date_fin: ChampPropose[date] = field(default_factory=ChampPropose)
    duree_mois: ChampPropose[int] = field(default_factory=ChampPropose)
    objet: ChampPropose[str] = field(default_factory=ChampPropose)
    partenaire: ChampPropose[str] = field(default_factory=ChampPropose)
    reference: ChampPropose[str] = field(default_factory=ChampPropose)
    avertissements: list[str] = field(default_factory=list)
