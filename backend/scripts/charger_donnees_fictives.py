"""Charge dans SQLite le jeu fictif partagé avec le frontend.

À lancer depuis la racine de ConvenTrack :
    .venv/bin/python -m backend.scripts.charger_donnees_fictives

L'import est idempotent. Il refuse de s'exécuter sur une base qui contient déjà
les données métier d'un autre jeu, afin de ne rien écraser.
"""

import json
from datetime import date
from pathlib import Path

from sqlalchemy import func, select

from backend.commun.base_de_donnees import SessionLocal
from backend.commun.securite import hacher_mot_de_passe
from backend.comptes.modeles.profil import Profil
from backend.comptes.modeles.utilisateur import Utilisateur
from backend.config.parametres import DOSSIER_PDF
from backend.conventions.modeles.convention import Convention
from backend.conventions.modeles.convention_partenaire import ConventionPartenaire
from backend.conventions.modeles.type_convention import TypeConvention
from backend.documents.modeles.version_document import VersionDocument
from backend.echeances.modeles.parametre import Parametre
from backend.main import initialiser_base
from backend.partenaires.modeles.partenaire import Partenaire
from backend.suivi.modeles.activite_suivi import ActiviteSuivi
from backend.suivi.modeles.engagement import Engagement

CHEMIN_DONNEES = Path(__file__).with_name("donnees_fictives.json")
CLE_IMPORT = "jeuFictifCharge"


def _pdf_fictif() -> bytes:
    """Construit un PDF minimal et valide pour la version documentaire de démonstration."""
    contenu_page = b"BT /F1 12 Tf 72 720 Td (Document fictif ConvenTrack - demonstration) Tj ET"
    objets = [
        b"<< /Type /Catalog /Pages 2 0 R >>",
        b"<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
        (
            b"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] "
            b"/Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>"
        ),
        b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
        (
            b"<< /Length "
            + str(len(contenu_page)).encode("ascii")
            + b" >>\nstream\n"
            + contenu_page
            + b"\nendstream"
        ),
    ]
    resultat = bytearray(b"%PDF-1.4\n%\xe2\xe3\xcf\xd3\n")
    decalages = [0]
    for numero, objet in enumerate(objets, start=1):
        decalages.append(len(resultat))
        resultat.extend(f"{numero} 0 obj\n".encode("ascii"))
        resultat.extend(objet)
        resultat.extend(b"\nendobj\n")
    debut_xref = len(resultat)
    resultat.extend(f"xref\n0 {len(objets) + 1}\n".encode("ascii"))
    resultat.extend(b"0000000000 65535 f \n")
    for decalage in decalages[1:]:
        resultat.extend(f"{decalage:010d} 00000 n \n".encode("ascii"))
    resultat.extend(
        (
            f"trailer\n<< /Size {len(objets) + 1} /Root 1 0 R >>\nstartxref\n{debut_xref}\n%%EOF\n"
        ).encode("ascii")
    )
    return bytes(resultat)


def _charger() -> str:
    donnees = json.loads(CHEMIN_DONNEES.read_text(encoding="utf-8"))
    initialiser_base()
    versions = donnees["versions"]
    racine_pdf = Path(DOSSIER_PDF).resolve()
    contenu_pdf = _pdf_fictif()
    pdf_cree = False

    try:
        with SessionLocal.begin() as session:
            if session.get(Parametre, CLE_IMPORT) is not None:
                return "Jeu fictif déjà présent : aucun changement effectué."

            tables_metier = (
                Utilisateur,
                Partenaire,
                Convention,
                Engagement,
                ActiviteSuivi,
                VersionDocument,
            )
            effectifs = {
                modele.__tablename__: session.scalar(select(func.count()).select_from(modele)) or 0
                for modele in tables_metier
            }
            non_vides = {nom: nombre for nom, nombre in effectifs.items() if nombre}
            if non_vides:
                detail = ", ".join(f"{nom}={nombre}" for nom, nombre in non_vides.items())
                raise RuntimeError(
                    "La base contient déjà des données métier ("
                    f"{detail}). Import annulé pour les préserver."
                )

            profils = {profil.code: profil for profil in session.scalars(select(Profil)).all()}
            comptes: dict[int, Utilisateur] = {}
            for ligne in donnees["comptes"]:
                compte = Utilisateur(
                    id=ligne["id"],
                    identifiant=ligne["identifiant"],
                    courriel=ligne.get("courriel", f"{ligne['identifiant']}@example.test"),
                    nom=ligne["nom"],
                    prenom=ligne["prenom"],
                    mot_de_passe_hash=hacher_mot_de_passe(donnees["motDePasseDemo"]),
                    actif=ligne["actif"],
                    profil_id=profils[ligne["profil"]].id,
                )
                session.add(compte)
                comptes[compte.id] = compte

            types = {
                type_convention.libelle: type_convention
                for type_convention in session.scalars(select(TypeConvention)).all()
            }
            for libelle in donnees["typesConvention"]:
                if libelle not in types:
                    type_convention = TypeConvention(libelle=libelle)
                    session.add(type_convention)
                    types[libelle] = type_convention

            partenaires: dict[int, Partenaire] = {}
            for ligne in donnees["partenaires"]:
                partenaire = Partenaire(
                    id=ligne["id"],
                    nom=ligne["nom"],
                    sigle=ligne.get("sigle"),
                    type_organisation=ligne["typeOrganisation"],
                    pays=ligne["pays"],
                    ville=ligne.get("ville"),
                    site_web=ligne.get("siteWeb"),
                    contacts=ligne.get("contacts"),
                )
                session.add(partenaire)
                partenaires[partenaire.id] = partenaire

            conventions: dict[int, Convention] = {}
            for ligne in donnees["conventions"]:
                convention = Convention(
                    id=ligne["id"],
                    reference=ligne["reference"],
                    intitule=ligne["intitule"],
                    objet=ligne.get("objet"),
                    type_id=types[ligne["type"]].id,
                    date_signature=(
                        date.fromisoformat(ligne["dateSignature"])
                        if ligne.get("dateSignature")
                        else None
                    ),
                    date_effet=date.fromisoformat(ligne["dateEffet"]),
                    duree_mois=ligne.get("dureeMois"),
                    date_fin=date.fromisoformat(ligne["dateFin"]),
                    tacite_reconduction=ligne["taciteReconduction"],
                    statut=ligne["statut"],
                    confidentielle=ligne["confidentielle"],
                    responsable_suivi_id=ligne["responsableSuiviId"],
                )
                session.add(convention)
                conventions[convention.id] = convention
                for partenaire in ligne["partenaires"]:
                    session.add(
                        ConventionPartenaire(
                            convention_id=convention.id,
                            partenaire_id=partenaire["id"],
                        )
                    )

            for ligne in donnees["engagements"]:
                session.add(
                    Engagement(
                        id=ligne["id"],
                        convention_id=ligne["conventionId"],
                        partie_concernee=ligne["partieConcernee"],
                        description=ligne["description"],
                        echeance=date.fromisoformat(ligne["echeance"]),
                        statut=ligne["statut"],
                    )
                )

            for ligne in donnees["activites"]:
                session.add(
                    ActiviteSuivi(
                        id=ligne["id"],
                        convention_id=ligne["conventionId"],
                        type=ligne["type"],
                        date_activite=date.fromisoformat(ligne["dateActivite"]),
                        description=ligne.get("description"),
                        nb_beneficiaires=ligne["nbBeneficiaires"],
                    )
                )

            # Le frontend présente une version PDF pour la convention 1. On fournit
            # un petit PDF synthétique privé plutôt qu'une ligne pointant vers un fichier absent.
            for convention_id, lignes in versions.items():
                for ligne in lignes:
                    nom_pdf = f"fixture_convention_{convention_id}_v{ligne['numero']}.pdf"
                    chemin_pdf = racine_pdf / nom_pdf
                    chemin_pdf.parent.mkdir(parents=True, exist_ok=True)
                    if chemin_pdf.exists():
                        if chemin_pdf.read_bytes() != contenu_pdf:
                            raise RuntimeError(
                                f"Le fichier {chemin_pdf} existe déjà avec un contenu différent."
                            )
                    else:
                        chemin_pdf.write_bytes(contenu_pdf)
                        pdf_cree = True
                    session.add(
                        VersionDocument(
                            convention_id=int(convention_id),
                            numero=ligne["numero"],
                            nom_fichier=ligne["nomFichier"],
                            chemin_stockage=str(chemin_pdf),
                            date_depot=date.fromisoformat(ligne["dateDepot"]),
                            est_reference=ligne["estReference"],
                            deposant_id=1,
                        )
                    )

            parametre_delai = session.get(Parametre, "delaiAlerteJours")
            if parametre_delai is None:
                session.add(
                    Parametre(
                        cle="delaiAlerteJours",
                        valeur=str(donnees["parametres"]["delaiAlerteJours"]),
                    )
                )
            session.add(Parametre(cle=CLE_IMPORT, valeur=donnees["version"]))
    except Exception:
        if pdf_cree:
            chemin_pdf.unlink(missing_ok=True)
        raise

    return (
        f"Jeu fictif chargé : {len(donnees['comptes'])} comptes, "
        f"{len(donnees['partenaires'])} partenaires, "
        f"{len(donnees['conventions'])} conventions, "
        f"{len(donnees['engagements'])} engagements, "
        f"{len(donnees['activites'])} activités et {sum(map(len, versions.values()))} PDF."
    )


if __name__ == "__main__":
    print(_charger())
