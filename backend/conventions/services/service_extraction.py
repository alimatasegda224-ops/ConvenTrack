"""Adaptateur local entre API backend et module IA."""

from ia.extracteurs.extracteur_regex import ExtracteurRegex
from ia.lecteur_pdf import LecteurPdf, PdfInvalide, TexteNonLisible


def extraire(contenu_pdf: bytes) -> dict:
    texte = LecteurPdf().lire_texte(contenu_pdf)
    return ExtracteurRegex().extraire_metadonnees(texte).en_json()


__all__ = ["extraire", "PdfInvalide", "TexteNonLisible"]
