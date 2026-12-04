"""Normalisation du texte avant extraction (L2 partie 7) :
Unicode NFC, coupures de mots en fin de ligne, espaces multiples,
mois et nombres écrits en lettres (« 1er avril », « trois (3) ans » → 36 mois).
"""

import re
import unicodedata
from datetime import date, timedelta

MOIS = {
    "janvier": 1,
    "février": 2,
    "fevrier": 2,
    "mars": 3,
    "avril": 4,
    "mai": 5,
    "juin": 6,
    "juillet": 7,
    "août": 8,
    "aout": 8,
    "septembre": 9,
    "octobre": 10,
    "novembre": 11,
    "décembre": 12,
    "decembre": 12,
}

NOMBRES = {
    "un": 1,
    "une": 1,
    "deux": 2,
    "trois": 3,
    "quatre": 4,
    "cinq": 5,
    "six": 6,
    "sept": 7,
    "huit": 8,
    "neuf": 9,
    "dix": 10,
    "onze": 11,
    "douze": 12,
    "quinze": 15,
    "dix-huit": 18,
    "vingt": 20,
    "vingt-quatre": 24,
    "trente": 30,
    "trente-six": 36,
    "quarante-huit": 48,
    "soixante": 60,
}


def normaliser(texte: str) -> str:
    """NFC, apostrophes et espaces unifiés, mots coupés en fin de ligne recollés."""
    t = unicodedata.normalize("NFC", texte)
    t = t.replace("’", "'").replace(" ", " ").replace(" ", " ")
    t = re.sub(r"[–—]", "-", t)
    t = re.sub(r"(\w)-\n(\w)", r"\1\2", t)  # « élec-\ntrique » → « électrique »
    t = re.sub(r"[ \t]+", " ", t)
    t = re.sub(r" *\n *", "\n", t)
    t = re.sub(r"\n{3,}", "\n\n", t)
    return t.strip()


def sans_accents(texte: str) -> str:
    """Minuscules sans accents ni espaces superflus, pour comparer deux libellés."""
    decompose = unicodedata.normalize("NFD", texte.lower())
    return " ".join("".join(c for c in decompose if not unicodedata.combining(c)).split())


def en_ligne(texte: str) -> str:
    """Retours à la ligne et espaces multiples ramenés à une espace."""
    return " ".join(texte.split())


def nombre(mot: str) -> int | None:
    """« trois » → 3, « dix-huit » → 18 ; None si le mot n'est pas un nombre connu."""
    return NOMBRES.get(mot.lower())


def ajouter_mois(depart: date, mois: int) -> date:
    """calculerDateFin (RG-02) : même jour du mois ; dernier jour du mois s'il n'existe pas."""
    total = depart.month - 1 + mois
    annee, mois_final = depart.year + total // 12, total % 12 + 1
    suivant = date(annee + mois_final // 12, mois_final % 12 + 1, 1)
    return date(annee, mois_final, min(depart.day, (suivant - timedelta(days=1)).day))
