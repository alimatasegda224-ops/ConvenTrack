from ia.metadonnees_proposees import MetadonneesProposees


def test_champs_vides_par_defaut():
    m = MetadonneesProposees()
    assert m.date_fin.valeur is None
    assert m.avertissements == []
