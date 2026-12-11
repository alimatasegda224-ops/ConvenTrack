"""Mesure de l'objectif O4 : au moins 42 champs justes sur 60 (70 %), L2 partie 7.

Deux mesures : sur le texte des conventions (plié comme l'extraction d'un PDF, sans dépendance)
et sur les vrais PDF (chaîne complète LecteurPdf → ExtracteurRegex, nécessite pdfplumber).
"""

import textwrap
from pathlib import Path

import pytest

from ia.donnees.conventions_fictives import CONTROLE, CONVENTIONS
from ia.evaluation import SEUIL_O4, charger_verite, evaluer, rapport
from ia.extracteurs.extracteur_regex import ExtracteurRegex

DOSSIER_PDF = Path(__file__).parents[1] / "donnees" / "pdf_fictifs"


def plier(texte: str, largeur: int = 95) -> str:
    """Retours à la ligne au milieu des phrases, comme dans le texte extrait d'un PDF."""
    return "\n".join(
        "\n".join(textwrap.wrap(ligne, largeur)) if ligne else "" for ligne in texte.splitlines()
    )


def test_verite_terrain_complete():
    verite = charger_verite()
    assert sorted(verite) == sorted(CONVENTIONS)
    assert sum(len(v) for v in verite.values()) == 60


@pytest.mark.parametrize("largeur", [70, 95])
def test_objectif_o4_sur_le_texte(largeur):
    extracteur, verite = ExtracteurRegex(), charger_verite()
    propositions = {
        n: extracteur.extraire_metadonnees(plier(t, largeur)) for n, t in CONVENTIONS.items()
    }
    resultat = evaluer(propositions, verite)
    assert resultat.taux >= SEUIL_O4, rapport(resultat, "Texte")
    controle = evaluer(propositions, {n: verite[n] for n in CONTROLE})
    assert controle.taux >= SEUIL_O4, rapport(controle, "Contrôle (PDF 7 à 10)")


def test_objectif_o4_sur_les_pdf():
    pytest.importorskip("pdfplumber")
    from ia.lecteur_pdf import LecteurPdf

    lecteur, extracteur, verite = LecteurPdf(), ExtracteurRegex(), charger_verite()
    propositions = {
        nom: extracteur.extraire_metadonnees(lecteur.lire_texte(DOSSIER_PDF / nom))
        for nom in verite
    }
    resultat = evaluer(propositions, verite)
    assert resultat.taux >= SEUIL_O4, rapport(resultat, "PDF")
