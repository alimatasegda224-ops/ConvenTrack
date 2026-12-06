"""Conversion explicite des modèles ORM vers le contrat JSON du frontend."""

from backend.comptes.modeles.utilisateur import Utilisateur
from backend.conventions.modeles.convention import Convention
from backend.partenaires.modeles.partenaire import Partenaire


def partenaire_json(p: Partenaire) -> dict:
    resultat = {
        "id": p.id,
        "nom": p.nom,
        "typeOrganisation": p.type_organisation,
        "pays": p.pays,
    }
    optionnels = {"sigle": p.sigle, "ville": p.ville, "siteWeb": p.site_web, "contacts": p.contacts}
    resultat.update({cle: valeur for cle, valeur in optionnels.items() if valeur is not None})
    return resultat


def convention_json(c: Convention, inclure_versions: bool = False) -> dict:
    resultat = {
        "id": c.id,
        "reference": c.reference,
        "intitule": c.intitule,
        "type": c.type_convention.libelle,
        "dateEffet": c.date_effet.isoformat(),
        "dateFin": c.date_fin.isoformat(),
        "taciteReconduction": c.tacite_reconduction,
        "statut": c.statut,
        "confidentielle": c.confidentielle,
        "partenaires": [partenaire_json(lien.partenaire) for lien in c.partenaires_lies],
        "responsableSuiviId": c.responsable_suivi_id,
    }
    optionnels = {
        "objet": c.objet,
        "dateSignature": c.date_signature.isoformat() if c.date_signature else None,
        "dureeMois": c.duree_mois,
    }
    resultat.update({cle: valeur for cle, valeur in optionnels.items() if valeur is not None})
    if inclure_versions:
        resultat["versions"] = [
            {
                "numero": v.numero,
                "nomFichier": v.nom_fichier,
                "dateDepot": v.date_depot.isoformat(),
                "estReference": v.est_reference,
            }
            for v in sorted(c.versions, key=lambda version: version.numero)
        ]
    return resultat


def utilisateur_json(u: Utilisateur) -> dict:
    return {
        "id": u.id,
        "identifiant": u.identifiant,
        "nom": u.nom,
        "prenom": u.prenom,
        "profil": u.profil.code,
    }
