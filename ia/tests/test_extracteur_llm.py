"""ExtracteurLlm : contrôles des propositions du modèle et secours par les règles.

Le modèle est remplacé par un générateur factice : ces tests ne téléchargent rien.
"""

import json
from datetime import date

from ia.extracteurs.extracteur_llm import CHAMPS, ExtracteurLlm

TEXTE = """Réf. : 2iE/DRI/PART/2027-017
ACCORD-CADRE DE COOPÉRATION
Les soussignés : la Fondation Tiibo pour l'Énergie Rurale, dont le siège est à Koudougou,
et l'Institut 2iE.
Article premier : Finalité de l'accord
Le présent accord fixe le cadre de projets communs de recherche sur les mini-réseaux solaires.
Article 3 : Entrée en vigueur et durée
L'accord entre en application à la date de sa signature par la dernière des Parties. Il est
valable cinq années, sauf dénonciation notifiée trois mois avant son terme.
À l'issue de cette période il se renouvelle par tacite reconduction.
Pour l'Institut, le suivi est confié à Mme Fatou Zongo (fictif).
Ouagadougou, le 3 mars 2027
"""


def reponse(**champs) -> str:
    vides = {c: {"valeur": None, "extrait": None} for c in CHAMPS}
    vides.update({c: {"valeur": v, "extrait": e} for c, (v, e) in champs.items()})
    return json.dumps(vides)


def extraire(reponse_modele: str):
    return ExtracteurLlm(generateur=lambda consigne, texte: reponse_modele).extraire_metadonnees(
        TEXTE
    )


def test_propositions_justifiees_retenues_et_fin_calculee():
    r = extraire(
        reponse(
            reference=("2iE/DRI/PART/2027-017", "Réf. : 2iE/DRI/PART/2027-017"),
            partenaire=("Fondation Tiibo pour l'Énergie Rurale", "la Fondation Tiibo pour"),
            objet=("cadre de projets communs de recherche", "fixe le cadre de projets communs"),
            date_signature=("2027-03-03", "Ouagadougou, le 3 mars 2027"),
            date_effet=("2027-03-03", "entre en application à la date de sa signature"),
            duree_mois=(60, "valable cinq années"),
        )
    )
    assert r.reference.valeur == "2iE/DRI/PART/2027-017"
    assert r.partenaire.valeur == "Fondation Tiibo pour l'Énergie Rurale"
    assert r.date_effet.valeur == date(2027, 3, 3)
    assert r.duree_mois.valeur == 60
    assert r.date_fin.valeur == date(2032, 3, 3)  # RG-02 : date d'effet + durée


def test_extrait_absent_du_texte_ecarte():
    r = extraire(reponse(partenaire=("Université Imaginaire", "entre l'Université Imaginaire")))
    assert r.partenaire.valeur is None


def test_nom_absent_du_texte_ecarte_meme_avec_un_vrai_extrait():
    r = extraire(reponse(partenaire=("Fondation Inventée", "la Fondation Tiibo pour")))
    assert r.partenaire.valeur is None


def test_date_mal_formee_ou_impossible_ecartee():
    r = extraire(
        reponse(
            date_signature=("3 mars 2027", "Ouagadougou, le 3 mars 2027"),
            date_effet=("2027-02-31", "entre en application"),
        )
    )
    assert r.date_signature.valeur == date(2027, 3, 3)  # reprise des règles
    assert r.date_effet.valeur is None


def test_preavis_pris_pour_une_duree_ecarte_si_hors_bornes():
    r = extraire(reponse(duree_mois=(0, "trois mois avant son terme")))
    assert r.duree_mois.valeur == 60  # les règles trouvent « cinq années »


def test_divergence_entre_modele_et_regles_signalee():
    r = extraire(reponse(duree_mois=(3, "trois mois avant son terme")))
    assert r.duree_mois.valeur == 3
    assert any("Deux lectures possibles pour la durée" in a for a in r.avertissements)


def test_reponse_illisible_bascule_sur_les_regles():
    r = extraire("ceci n'est pas du JSON")
    assert r.duree_mois.valeur == 60
    assert any("n'a pas répondu" in a for a in r.avertissements)


def test_sans_modele_les_regles_seules_avec_avertissement():
    r = ExtracteurLlm(chemin_modele="introuvable.gguf").extraire_metadonnees(TEXTE)
    assert r.duree_mois.valeur == 60
    assert any("indisponible" in a for a in r.avertissements)


def test_champs_du_formulaire_proposes_par_le_modele():
    r = extraire(
        reponse(
            intitule=("Accord-cadre de coopération", "ACCORD-CADRE DE COOPÉRATION"),
            type_convention=("recherche", "projets communs de recherche"),
            tacite_reconduction=(True, "il se renouvelle par tacite reconduction"),
            responsable_suivi=("Mme Fatou Zongo", "le suivi est confié à Mme Fatou Zongo"),
        )
    )
    assert r.intitule.valeur == "Accord-cadre de coopération"
    assert r.type_convention.valeur == "Recherche"  # ramené au libellé du catalogue
    assert r.tacite_reconduction.valeur is True
    assert r.responsable_suivi.valeur == "Fatou Zongo"  # civilité retirée


def test_type_hors_catalogue_et_responsable_absent_du_texte_ecartes():
    r = extraire(
        reponse(
            type_convention=("Coopération", "ACCORD-CADRE DE COOPÉRATION"),
            responsable_suivi=("Awa Ouattara", "le suivi est confié à Mme Fatou Zongo"),
            tacite_reconduction=("peut-être", "il se renouvelle par tacite reconduction"),
        )
    )
    assert r.type_convention.valeur is None
    assert r.responsable_suivi.valeur is None
    assert r.tacite_reconduction.valeur is None


def test_nouveaux_champs_dans_la_reponse_de_l_api():
    corps = extraire(reponse(tacite_reconduction=(False, "valable cinq années"))).en_json()
    assert corps["taciteReconduction"] == {"valeur": False, "extrait": "valable cinq années"}
    assert {"intitule", "typeConvention", "responsableSuivi"} <= corps.keys()


def test_booleen_ecrit_en_texte_accepte():
    r = extraire(reponse(tacite_reconduction=("true", "il se renouvelle par tacite reconduction")))
    assert r.tacite_reconduction.valeur is True
