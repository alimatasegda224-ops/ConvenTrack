"""Création et visibilité du registre des conventions (RG-01, RG-02)."""

import pytest
from pydantic import ValidationError

from backend.commun.erreurs import ErreurMetier
from backend.conventions.modeles.schemas import ConventionEntree
from backend.conventions.services.service_conventions import creer, lister


def entree(jeu, **champs):
    contenu = {
        "reference": "CONV-NOUVELLE-001",
        "intitule": "Stage ingénieur",
        "type": "Stage",
        "partenaireIds": [jeu["partenaires"][0].id],
        "responsableSuiviId": jeu["utilisateurs"]["responsable"].id,
        "dateEffet": "2025-01-01",
        "dateFin": "2026-01-01",
        "dureeMois": 12,
        "taciteReconduction": False,
        "confidentielle": False,
    }
    contenu.update(champs)
    return ConventionEntree.model_validate(contenu)


def test_rg01_refuse_absence_de_partenaire_au_schema(jeu):
    with pytest.raises(ValidationError):
        entree(jeu, partenaireIds=[])


def test_rg02_refuse_fin_incoherente_avec_duree(db_session, jeu):
    with pytest.raises(ErreurMetier) as erreur:
        creer(
            db_session,
            jeu["utilisateurs"]["gestionnaire"],
            entree(jeu, dateFin="2025-12-31"),
        )
    assert erreur.value.code == "RG-02"


def test_creation_valide_et_reference_unique(db_session, jeu):
    donnees = entree(jeu)
    creee = creer(db_session, jeu["utilisateurs"]["gestionnaire"], donnees)
    assert creee.statut == "BROUILLON"
    assert len(creee.partenaires) == 1
    with pytest.raises(ErreurMetier) as erreur:
        creer(db_session, jeu["utilisateurs"]["gestionnaire"], donnees)
    assert erreur.value.code == "REFERENCE_EXISTANTE"


def test_responsable_ne_voit_que_ses_conventions(db_session, jeu):
    a = jeu["creer_convention"](reference="CONV-A", responsable="responsable")
    jeu["creer_convention"](reference="CONV-B", responsable="autre_responsable")
    trouvees = lister(db_session, jeu["utilisateurs"]["responsable"], None, None, None, None, 1)
    assert [ligne["reference"] for ligne in trouvees["elements"]] == [a.reference]
