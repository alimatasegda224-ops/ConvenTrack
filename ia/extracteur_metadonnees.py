"""Interface ExtracteurMetadonnees (patron Stratégie, ADR-02).

Les services métier ne connaissent que cette interface : ExtracteurRegex (v1)
peut être remplacé par ExtracteurSpacy sans modifier ServiceExtraction.
"""

from typing import Protocol

from ia.metadonnees_proposees import MetadonneesProposees


class ExtracteurMetadonnees(Protocol):
    def extraire_metadonnees(self, texte: str) -> MetadonneesProposees:
        """Propose les métadonnées d'une convention à partir de son texte."""
        ...
