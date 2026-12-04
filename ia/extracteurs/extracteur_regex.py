"""ExtracteurRegex : version 1 du composant, par expressions régulières (ADR-02)."""
from ia.metadonnees_proposees import MetadonneesProposees


class ExtracteurRegex:
    def extraire_metadonnees(self, texte: str) -> MetadonneesProposees:
        """Dates, durée, objet et partenaire repérés par les mots voisins (L2 partie 7, étapes 2 à 6)."""
        raise NotImplementedError("À implémenter (Sprint 2, US-09)")
