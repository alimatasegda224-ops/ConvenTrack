"""Détection de doublons et création de partenaires (US-03)."""

import pytest

from backend.commun.erreurs import ErreurMetier
from backend.partenaires.modeles.schemas import PartenaireEntree
from backend.partenaires.services.service_partenaires import creer, lister


def test_doublon_normalise_accents_casse_et_pays(db_session, jeu):
    donnees = PartenaireEntree.model_validate(
        {
            "nom": "UNIVERSITE ALPHA",
            "sigle": "UA",
            "typeOrganisation": "Université",
            "pays": "burkina faso",
        }
    )
    with pytest.raises(ErreurMetier) as erreur:
        creer(db_session, jeu["utilisateurs"]["gestionnaire"], donnees)
    assert erreur.value.code == "DOUBLON"
    assert erreur.value.id_existant == jeu["partenaires"][0].id


def test_creation_confirmee_et_recherche_accent_insensible(db_session, jeu):
    donnees = PartenaireEntree.model_validate(
        {
            "nom": "Université Alpha",
            "typeOrganisation": "Université",
            "pays": "Burkina Faso",
            "confirmerDoublon": True,
        }
    )
    cree = creer(db_session, jeu["utilisateurs"]["gestionnaire"], donnees)
    assert cree.id != jeu["partenaires"][0].id
    assert [p.nom for p in lister(db_session, q="universite alpha", pays="BURKINA FASO")] == [
        "Université Alpha",
        "Université Alpha",
    ]
