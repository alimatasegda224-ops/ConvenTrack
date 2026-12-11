from datetime import date

from ia.normalisation import ajouter_mois, nombre, normaliser, sans_accents


def test_mots_coupes_apostrophes_et_espaces():
    assert (
        normaliser("l\u2019assainis-\nsement   autonome\u00a0rural")
        == "l'assainissement autonome rural"
    )


def test_nombres_en_lettres():
    assert nombre("trois") == 3
    assert nombre("Dix-huit") == 18
    assert nombre("plusieurs") is None


def test_sans_accents():
    assert sans_accents("  École  ZETA ") == "ecole zeta"


def test_ajouter_mois_rg02():
    assert ajouter_mois(date(2027, 1, 15), 36) == date(2030, 1, 15)  # critère d'US-04
    assert ajouter_mois(date(2027, 1, 31), 1) == date(2027, 2, 28)
