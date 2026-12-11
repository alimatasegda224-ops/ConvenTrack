"""Schémas Pydantic partagés et conventions JSON de l’API."""

import re

from pydantic import BaseModel, ConfigDict


def vers_camel(nom: str) -> str:
    """Convertit un nom Python snake_case en camelCase JSON."""
    return re.sub(r"_([a-z])", lambda m: m.group(1).upper(), nom)


class SchemaAPI(BaseModel):
    model_config = ConfigDict(
        alias_generator=vers_camel,
        populate_by_name=True,
        from_attributes=True,
    )


class PageResultats[T](SchemaAPI):
    elements: list[T]
    total: int
    page: int
