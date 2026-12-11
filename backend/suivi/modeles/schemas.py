from datetime import date
from typing import Literal

from pydantic import Field

from backend.commun.schemas import SchemaAPI
from backend.conventions.modeles.schemas import ConventionSortie


class EngagementEntree(SchemaAPI):
    partie_concernee: str = Field(min_length=1, max_length=200)
    description: str = Field(min_length=1)
    echeance: date


class EngagementSortie(EngagementEntree):
    id: int
    convention_id: int
    statut: Literal["A_REALISER", "REALISE", "EN_RETARD"]


class EngagementRealiserEntree(SchemaAPI):
    id: int = Field(gt=0)
    statut: Literal["REALISE"]


class ActiviteEntree(SchemaAPI):
    type: Literal["MOBILITE", "STAGE", "PROJET", "EVENEMENT"]
    date_activite: date
    description: str | None = None
    nb_beneficiaires: int = Field(ge=0)


class ActiviteSortie(ActiviteEntree):
    id: int
    convention_id: int


class ConventionSuivieSortie(SchemaAPI):
    convention: ConventionSortie
    nb_engagements: int
    nb_en_retard: int


class SuiviSortie(SchemaAPI):
    convention: ConventionSortie
    engagements: list[EngagementSortie]
    activites: list[ActiviteSortie]
