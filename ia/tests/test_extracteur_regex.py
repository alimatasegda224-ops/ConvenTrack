"""Règles d'ExtracteurRegex (L2 partie 7, étapes 2 à 6), sur de courts textes."""

from datetime import date

from ia.extracteurs.extracteur_regex import ExtracteurRegex

extraire = ExtracteurRegex().extraire_metadonnees

PARTIES = (
    "Entre :\nL'Institut International d'Ingénierie de l'Eau et de l'Environnement (2iE), "
    "d'une part,\nEt :\nL'Université Alpha (fictif), Abidjan, d'autre part.\n"
)


def test_exemple_du_l2_dates_en_lettres_et_duree_en_lettres():
    m = extraire(
        PARTIES + "Article 3 - Durée\nLa convention est conclue pour une durée de trois (3) ans. "
        "Elle prend effet le 1er avril 2026.\nFait à Ouagadougou, le 12 mars 2026."
    )
    assert m.date_effet.valeur == date(2026, 4, 1)
    assert m.date_effet.extrait == "prend effet le 1er avril 2026"
    assert m.duree_mois.valeur == 36
    assert m.duree_mois.extrait == "trois (3) ans"
    assert m.date_signature.valeur == date(2026, 3, 12)
    # date de fin absente : calculée (RG-02)
    assert m.date_fin.valeur == date(2029, 4, 1)
    assert "RG-02" in m.date_fin.extrait


def test_le_mot_le_plus_proche_rattache_la_date():
    m = extraire("La convention est valable du 01/02/2025 jusqu'au 31/01/2027.")
    assert m.date_effet.valeur == date(2025, 2, 1)
    assert m.date_fin.valeur == date(2027, 1, 31)
    assert m.duree_mois.valeur == 24  # déduite des dates
    assert m.avertissements == []


def test_date_sans_mot_indicateur_laissee_vide():
    m = extraire("Le comité s'est réuni le 3 mars 2026 pour en discuter.")
    assert m.date_signature.valeur is None
    assert m.date_effet.valeur is None


def test_entree_en_vigueur_a_la_signature():
    m = extraire(
        "Il entre en vigueur à la date de sa signature par les deux parties.\n"
        "Ouagadougou, le 1er mars 2025"
    )
    assert m.date_signature.valeur == date(2025, 3, 1)
    assert m.date_effet.valeur == date(2025, 3, 1)


def test_preavis_n_est_pas_une_duree():
    m = extraire(
        "Article 4 - Résiliation\n"
        "La convention peut être résiliée avec un préavis de trois (3) mois."
    )
    assert m.duree_mois.valeur is None


def test_incoherence_signalee_rg02():
    m = extraire(
        "Durée : vingt-quatre (24) mois. Elle prend effet le 01/02/2025 et expire le 31/12/2028."
    )
    assert m.duree_mois.valeur == 24
    assert len(m.avertissements) == 1
    assert "à vérifier (RG-02)" in m.avertissements[0]


def test_partenaire_cite_en_premier_ou_en_second():
    assert extraire(PARTIES).partenaire.valeur == "Université Alpha (fictif)"
    premier = extraire(
        "Entre l'association Eau Pour Tous (fictif), dont le siège est à Lyon, d'une part, "
        "et 2iE, d'autre part."
    )
    assert premier.partenaire.valeur == "Eau Pour Tous (fictif)"


def test_retour_a_la_ligne_entre_deux_mots_du_pdf():
    # cas réel de pdf_03 : pdfplumber coupe « d'une\npart » et « prend\neffet »
    m = extraire(
        "Entre 2iE, d'une\npart,\net l'association Eau Pour Tous (fictif), dont le siège est "
        "à Lyon, d'autre\npart.\nL'accord prend\neffet le 1er mars 2025."
    )
    assert m.partenaire.valeur == "Eau Pour Tous (fictif)"
    assert m.date_effet.valeur == date(2025, 3, 1)


def test_objet_sous_la_rubrique_ou_sur_la_meme_ligne():
    sous = extraire("Article premier - Objet\nLe présent accord a pour objet un projet commun.\n")
    assert sous.objet.valeur == "Le présent accord a pour objet un projet commun."
    meme_ligne = extraire("Objet : Le protocole crée un double diplôme. Les modalités suivent.")
    assert meme_ligne.objet.valeur == "Le protocole crée un double diplôme."


def test_objet_au_debut_d_une_ligne_pliee_n_est_pas_une_rubrique():
    m = extraire("La présente convention a pour\nobjet d'organiser la mobilité.")
    assert m.objet.valeur is None


def test_reference_et_extrait_limite_a_120_caracteres():
    m = extraire("Référence : CONV-2026-011\n" + PARTIES)
    assert m.reference.valeur == "CONV-2026-011"
    assert all(
        len(champ.extrait or "") <= 120
        for champ in (m.date_signature, m.date_effet, m.objet, m.partenaire)
    )


def test_texte_vide_tous_les_champs_vides():
    m = extraire("")
    assert m.en_json()["dateFin"] == {"valeur": None, "extrait": None}
    assert m.avertissements == []


def test_sortie_json_en_camel_case():
    corps = extraire(PARTIES + "Elle prend effet le 1er avril 2026.").en_json()
    assert corps["dateEffet"]["valeur"] == "2026-04-01"
    assert set(corps) == {
        "dateSignature",
        "dateEffet",
        "dateFin",
        "dureeMois",
        "objet",
        "partenaire",
        "reference",
        "intitule",
        "typeConvention",
        "taciteReconduction",
        "responsableSuivi",
        "avertissements",
    }
