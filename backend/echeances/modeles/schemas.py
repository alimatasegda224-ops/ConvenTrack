from datetime import datetime

from backend.commun.schemas import SchemaAPI
from backend.conventions.modeles.schemas import ConventionSortie


class EcheancesSortie(SchemaAPI):
    a_renouveler: list[ConventionSortie]
    expirees: list[ConventionSortie]
    delai_alerte_jours: int
    derniere_mise_a_jour: datetime


class ParametreEntree(SchemaAPI):
    valeur: str
