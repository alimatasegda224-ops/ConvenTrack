from datetime import date

from backend.commun.schemas import SchemaAPI


class ComptageSortie(SchemaAPI):
    libelle: str
    nombre: int


class IndicateursSortie(SchemaAPI):
    date_donnees: date
    par_statut: dict[str, int]
    par_type: list[ComptageSortie]
    par_pays: list[ComptageSortie]
    nb_partenaires: int
    nb_confidentielles: int
