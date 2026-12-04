"""LecteurPdf : extraction du texte d'un PDF, page par page (pdfplumber)."""

import io
from pathlib import Path
from typing import BinaryIO

SEUIL_TEXTE_MINIMUM = 50  # en dessous : PDF scanné, saisie manuelle (scénario 2 de US-09)


class TexteNonLisible(Exception):
    """Presque pas de texte (PDF scanné) : erreur TEXTE_NON_LISIBLE, réponse 422."""


class PdfInvalide(Exception):
    """Le fichier n'est pas un PDF lisible : réponse 422."""


class LecteurPdf:
    def lire_texte(self, source: str | Path | bytes | BinaryIO) -> str:
        """Renvoie le texte du PDF ; lève TexteNonLisible s'il est trop court.

        La source est un chemin, le contenu du fichier (bytes) ou un fichier ouvert :
        le service n'a pas besoin d'écrire le PDF sur le disque pour l'analyser.
        Traitement local : rien n'est envoyé à l'extérieur (ENF-02).
        """
        try:
            import pdfplumber
        except ImportError as erreur:  # dépendance du composant : ia/requirements.txt
            raise RuntimeError(
                "pdfplumber est requis : pip install -r ia/requirements.txt"
            ) from erreur

        flux = io.BytesIO(source) if isinstance(source, bytes) else source
        try:
            with pdfplumber.open(flux) as pdf:
                pages = [page.extract_text() or "" for page in pdf.pages]
        except Exception as erreur:  # pdfminer lève plusieurs types selon le défaut du fichier
            raise PdfInvalide("Le fichier n'est pas un PDF lisible.") from erreur

        texte = "\n\n".join(pages)
        if len(texte.strip()) < SEUIL_TEXTE_MINIMUM:
            raise TexteNonLisible("Texte non lisible : saisie manuelle")
        return texte
