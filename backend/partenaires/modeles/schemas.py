from pydantic import Field

from backend.commun.schemas import SchemaAPI


class PartenaireEntree(SchemaAPI):
    nom: str = Field(min_length=1, max_length=200)
    sigle: str | None = Field(default=None, max_length=40)
    type_organisation: str = Field(min_length=1, max_length=80)
    pays: str = Field(min_length=1, max_length=100)
    ville: str | None = Field(default=None, max_length=120)
    site_web: str | None = Field(default=None, max_length=255)
    contacts: str | None = None
    confirmer_doublon: bool = False


class PartenaireSortie(SchemaAPI):
    id: int
    nom: str
    sigle: str | None
    type_organisation: str
    pays: str
    ville: str | None
    site_web: str | None
    contacts: str | None


class FichePartenaireSortie(SchemaAPI):
    partenaire: PartenaireSortie
    conventions: list[object]
