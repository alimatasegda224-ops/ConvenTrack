"""Adaptateur local entre API backend et module IA."""

from backend.config.parametres import CHEMIN_MODELE_IA
from ia.extracteurs.extracteur_llm import ExtracteurLlm
from ia.extracteurs.extracteur_regex import ExtracteurRegex
from ia.lecteur_pdf import LecteurPdf, PdfInvalide, TexteNonLisible


def extraire(contenu_pdf: bytes) -> dict:
    texte = LecteurPdf().lire_texte(contenu_pdf)
    # Modèle local configuré : ExtracteurLlm (règles en secours) ; sinon, les règles seules.
    extracteur = ExtracteurLlm(CHEMIN_MODELE_IA) if CHEMIN_MODELE_IA else ExtracteurRegex()
    return extracteur.extraire_metadonnees(texte).en_json()


__all__ = ["extraire", "PdfInvalide", "TexteNonLisible"]
