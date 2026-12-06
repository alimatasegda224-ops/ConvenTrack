import re

from pydantic import Field, field_validator

from backend.commun.schemas import SchemaAPI


class ConnexionEntree(SchemaAPI):
    identifiant: str = Field(min_length=1, max_length=80)
    mot_de_passe: str = Field(min_length=1, alias="motDePasse")


class UtilisateurSortie(SchemaAPI):
    id: int
    identifiant: str
    nom: str
    prenom: str
    profil: str


class UtilisateurEntree(SchemaAPI):
    identifiant: str = Field(min_length=3, max_length=80)
    courriel: str = Field(min_length=5, max_length=120)
    nom: str = Field(min_length=1, max_length=120)
    prenom: str = Field(min_length=1, max_length=120)
    mot_de_passe: str = Field(min_length=8, max_length=128, alias="motDePasse")
    profil: str

    @field_validator("courriel")
    @classmethod
    def verifier_courriel(cls, valeur: str) -> str:
        valeur = valeur.strip().lower()
        if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", valeur):
            raise ValueError("Adresse courriel invalide.")
        return valeur


class UtilisateurModificationEntree(SchemaAPI):
    courriel: str = Field(min_length=5, max_length=120)
    nom: str = Field(min_length=1, max_length=120)
    prenom: str = Field(min_length=1, max_length=120)
    profil: str

    @field_validator("courriel")
    @classmethod
    def verifier_courriel(cls, valeur: str) -> str:
        valeur = valeur.strip().lower()
        if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", valeur):
            raise ValueError("Adresse courriel invalide.")
        return valeur


class ActivationEntree(SchemaAPI):
    actif: bool
