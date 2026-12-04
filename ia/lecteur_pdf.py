"""LecteurPdf : extraction du texte d'un PDF, page par page (pdfplumber)."""

SEUIL_TEXTE_MINIMUM = 50  # en dessous : PDF scanné, saisie manuelle (scénario 2 de US-09)


class TexteNonLisible(Exception):
    """Le PDF ne contient presque pas de texte (PDF scanné) : erreur TEXTE_NON_LISIBLE, réponse 422."""


class LecteurPdf:
    def lire_texte(self, chemin_pdf: str) -> str:
        """Renvoie le texte du PDF ; lève TexteNonLisible s'il est trop court."""
        raise NotImplementedError("À implémenter avec pdfplumber (Sprint 2, US-09)")
