from datetime import date

from pydantic import Field, model_validator

from backend.commun.schemas import SchemaAPI
from backend.partenaires.modeles.schemas import PartenaireSortie


class ConventionEntree(SchemaAPI):
    reference: str = Field(min_length=1, max_length=80)
    intitule: str = Field(min_length=1, max_length=255)
    objet: str | None = None
    type: str = Field(min_length=1, max_length=80)
    partenaire_ids: list[int] = Field(min_length=1)
    responsable_suivi_id: int
    date_signature: date | None = None
    date_effet: date
    duree_mois: int | None = Field(default=None, gt=0)
    date_fin: date
    tacite_reconduction: bool = False
    confidentielle: bool = False

    @model_validator(mode="after")
    def verifier_dates(self):
        if self.date_fin <= self.date_effet:
            raise ValueError("La date de fin doit être postérieure à la date d’effet.")
        return self


class ConventionModificationEntree(ConventionEntree):
    """Fiche complète reçue pour une mise à jour (le statut reste séparé)."""


class VersionDocumentSortie(SchemaAPI):
    numero: int
    nom_fichier: str
    date_depot: date
    est_reference: bool


class ConventionSortie(SchemaAPI):
    id: int
    reference: str
    intitule: str
    objet: str | None
    type: str
    date_signature: date | None
    date_effet: date
    duree_mois: int | None
    date_fin: date
    tacite_reconduction: bool
    statut: str
    confidentielle: bool
    partenaires: list[PartenaireSortie]
    responsable_suivi_id: int
    versions: list[VersionDocumentSortie] | None = None


class PageConventions(SchemaAPI):
    elements: list[ConventionSortie]
    total: int
    page: int


class StatutConventionEntree(SchemaAPI):
    statut: str


class ConfidentialiteEntree(SchemaAPI):
    confidentielle: bool
