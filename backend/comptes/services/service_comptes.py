"""Cas d’usage de connexion et recherche de comptes."""

import json

from sqlalchemy import func, select
from sqlalchemy.orm import Session, joinedload

from backend.commun.erreurs import ErreurMetier
from backend.commun.securite import hacher_mot_de_passe, verifier_mot_de_passe
from backend.comptes.modeles.journal_modification import JournalModification
from backend.comptes.modeles.profil import Profil
from backend.comptes.modeles.schemas import UtilisateurEntree, UtilisateurModificationEntree
from backend.comptes.modeles.utilisateur import Utilisateur


def authentifier(session: Session, identifiant: str, mot_de_passe: str) -> Utilisateur:
    utilisateur = session.scalar(
        select(Utilisateur)
        .options(joinedload(Utilisateur.profil))
        .where(Utilisateur.identifiant == identifiant.strip().lower())
    )
    if (
        not utilisateur
        or not utilisateur.actif
        or not verifier_mot_de_passe(mot_de_passe, utilisateur.mot_de_passe_hash)
    ):
        raise ErreurMetier(401, "AUTH", "Identifiant ou mot de passe incorrect")
    return utilisateur


def lister_responsables(session: Session) -> list[Utilisateur]:
    return list(
        session.scalars(
            select(Utilisateur)
            .options(joinedload(Utilisateur.profil))
            .where(Utilisateur.actif.is_(True))
            .join(Utilisateur.profil)
            .where(Profil.code == "RESPONSABLE_SUIVI")
            .order_by(Utilisateur.nom, Utilisateur.prenom)
        ).all()
    )


def creer_utilisateur(
    session: Session, acteur: Utilisateur, donnees: UtilisateurEntree
) -> Utilisateur:
    identifiant = donnees.identifiant.strip().lower()
    courriel = donnees.courriel.strip().lower()
    nom = donnees.nom.strip()
    prenom = donnees.prenom.strip()
    if not identifiant or not nom or not prenom:
        raise ErreurMetier(422, "VALIDATION", "Identifiant, nom et prénom sont obligatoires.")
    existant = session.scalar(
        select(Utilisateur.id).where(func.lower(Utilisateur.identifiant) == identifiant)
    )
    if existant is not None:
        raise ErreurMetier(
            409, "IDENTIFIANT_EXISTANT", "Cet identifiant est déjà utilisé.", ["identifiant"]
        )
    courriel_existant = session.scalar(
        select(Utilisateur.id).where(func.lower(Utilisateur.courriel) == courriel)
    )
    if courriel_existant is not None:
        raise ErreurMetier(
            409, "COURRIEL_EXISTANT", "Cette adresse courriel est déjà utilisée.", ["courriel"]
        )
    profil = session.scalar(select(Profil).where(Profil.code == donnees.profil))
    if profil is None:
        raise ErreurMetier(422, "PROFIL_INVALIDE", "Le profil indiqué est inconnu.", ["profil"])
    utilisateur = Utilisateur(
        identifiant=identifiant,
        courriel=courriel,
        nom=donnees.nom.strip(),
        prenom=donnees.prenom.strip(),
        mot_de_passe_hash=hacher_mot_de_passe(donnees.mot_de_passe),
        profil_id=profil.id,
        actif=True,
    )
    session.add(utilisateur)
    session.flush()
    session.add(
        JournalModification(
            utilisateur_id=acteur.id,
            entite="utilisateur",
            entite_id=utilisateur.id,
            action="CREATION",
        )
    )
    session.commit()
    session.refresh(utilisateur)
    return utilisateur


def changer_activation(
    session: Session, acteur: Utilisateur, utilisateur_id: int, actif: bool
) -> Utilisateur:
    cible = session.get(Utilisateur, utilisateur_id)
    if cible is None:
        raise ErreurMetier(404, "INTROUVABLE", "Compte utilisateur introuvable.")
    if cible.id == acteur.id and not actif:
        raise ErreurMetier(
            422, "COMPTE_COURANT", "Vous ne pouvez pas désactiver votre propre compte."
        )
    if cible.actif == actif:
        return cible
    cible.actif = actif
    session.add(
        JournalModification(
            utilisateur_id=acteur.id,
            entite="utilisateur",
            entite_id=cible.id,
            action="ACTIVATION" if actif else "DESACTIVATION",
        )
    )
    session.commit()
    session.refresh(cible)
    return cible


def modifier_utilisateur(
    session: Session,
    acteur: Utilisateur,
    utilisateur_id: int,
    donnees: UtilisateurModificationEntree,
) -> Utilisateur:
    cible = session.get(Utilisateur, utilisateur_id)
    if cible is None:
        raise ErreurMetier(404, "INTROUVABLE", "Compte utilisateur introuvable.")
    nom = donnees.nom.strip()
    prenom = donnees.prenom.strip()
    if not nom or not prenom:
        raise ErreurMetier(422, "VALIDATION", "Le nom et le prénom sont obligatoires.")
    profil = session.scalar(select(Profil).where(Profil.code == donnees.profil))
    if profil is None:
        raise ErreurMetier(422, "PROFIL_INVALIDE", "Le profil indiqué est inconnu.", ["profil"])
    if cible.id == acteur.id and profil.code != "ADMINISTRATEUR":
        raise ErreurMetier(
            422, "COMPTE_COURANT", "Vous ne pouvez pas retirer votre propre profil administrateur."
        )

    courriel = donnees.courriel.strip().lower()
    courriel_existant = session.scalar(
        select(Utilisateur.id).where(
            func.lower(Utilisateur.courriel) == courriel, Utilisateur.id != cible.id
        )
    )
    if courriel_existant is not None:
        raise ErreurMetier(
            409, "COURRIEL_EXISTANT", "Cette adresse courriel est déjà utilisée.", ["courriel"]
        )

    anciennes_valeurs = {
        "courriel": cible.courriel,
        "nom": cible.nom,
        "prenom": cible.prenom,
        "profil": cible.profil.code,
    }
    nouvelles_valeurs = {
        "courriel": courriel,
        "nom": nom,
        "prenom": prenom,
        "profil": profil.code,
    }
    changements = {
        cle: {"ancien": anciennes_valeurs[cle], "nouveau": nouvelle}
        for cle, nouvelle in nouvelles_valeurs.items()
        if anciennes_valeurs[cle] != nouvelle
    }
    if not changements:
        return cible

    cible.courriel = nouvelles_valeurs["courriel"]
    cible.nom = nouvelles_valeurs["nom"]
    cible.prenom = nouvelles_valeurs["prenom"]
    cible.profil = profil
    session.add(
        JournalModification(
            utilisateur_id=acteur.id,
            entite="utilisateur",
            entite_id=cible.id,
            action="MODIFICATION",
            details=json.dumps(changements, ensure_ascii=False),
        )
    )
    session.commit()
    session.refresh(cible)
    return cible
