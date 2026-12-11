"""Recherche et gestion des partenaires."""

import unicodedata

from sqlalchemy import select
from sqlalchemy.orm import Session

from backend.commun.erreurs import ErreurMetier
from backend.comptes.modeles.journal_modification import JournalModification
from backend.comptes.modeles.utilisateur import Utilisateur
from backend.partenaires.modeles.partenaire import Partenaire
from backend.partenaires.modeles.schemas import PartenaireEntree


def normaliser(texte: str | None) -> str:
    texte = unicodedata.normalize("NFKD", texte or "")
    return " ".join("".join(c for c in texte if not unicodedata.combining(c)).casefold().split())


def lister(session: Session, q: str | None = None, pays: str | None = None) -> list[Partenaire]:
    partenaires = list(session.scalars(select(Partenaire).order_by(Partenaire.nom)).all())
    recherche = normaliser(q)
    return [
        p
        for p in partenaires
        if (not pays or normaliser(p.pays) == normaliser(pays))
        and (not recherche or recherche in normaliser(f"{p.nom} {p.sigle or ''} {p.ville or ''}"))
    ]


def lire(session: Session, partenaire_id: int) -> Partenaire:
    partenaire = session.get(Partenaire, partenaire_id)
    if partenaire is None:
        raise ErreurMetier(404, "INTROUVABLE", "Partenaire introuvable.")
    return partenaire


def creer(session: Session, utilisateur: Utilisateur, donnees: PartenaireEntree) -> Partenaire:
    if not donnees.nom.strip() or not donnees.type_organisation.strip() or not donnees.pays.strip():
        raise ErreurMetier(422, "VALIDATION", "Nom, type d’organisation et pays sont obligatoires.")
    candidats = session.scalars(select(Partenaire)).all()
    meme_pays = [p for p in candidats if normaliser(p.pays) == normaliser(donnees.pays)]
    doublon = next(
        (
            p
            for p in meme_pays
            if normaliser(p.nom) == normaliser(donnees.nom)
            or (donnees.sigle and normaliser(p.sigle) == normaliser(donnees.sigle))
        ),
        None,
    )
    if doublon and not donnees.confirmer_doublon:
        raise ErreurMetier(409, "DOUBLON", "Partenaire déjà existant", id_existant=doublon.id)
    partenaire = Partenaire(
        nom=donnees.nom.strip(),
        sigle=donnees.sigle.strip() or None if donnees.sigle else None,
        type_organisation=donnees.type_organisation.strip(),
        pays=donnees.pays.strip(),
        ville=donnees.ville.strip() or None if donnees.ville else None,
        site_web=donnees.site_web.strip() or None if donnees.site_web else None,
        contacts=donnees.contacts.strip() or None if donnees.contacts else None,
    )
    session.add(partenaire)
    session.flush()
    session.add(
        JournalModification(
            utilisateur_id=utilisateur.id,
            entite="partenaire",
            entite_id=partenaire.id,
            action="CREATION",
        )
    )
    session.commit()
    session.refresh(partenaire)
    return partenaire
