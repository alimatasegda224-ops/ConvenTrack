"""Gestion des engagements dans les conventions suivies."""

import json
from datetime import date

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from backend.commun.erreurs import ErreurMetier
from backend.commun.serialisation import convention_json
from backend.commun.visibilite import peut_voir_convention
from backend.comptes.modeles.journal_modification import JournalModification
from backend.comptes.modeles.utilisateur import Utilisateur
from backend.conventions.modeles.convention import Convention
from backend.conventions.modeles.convention_partenaire import ConventionPartenaire
from backend.suivi.modeles.engagement import Engagement
from backend.suivi.modeles.schemas import EngagementEntree


def _convention_suivie(
    session: Session, convention_id: int, utilisateur: Utilisateur
) -> Convention:
    convention = session.scalar(
        select(Convention)
        .where(Convention.id == convention_id)
        .options(
            selectinload(Convention.partenaires_lies).selectinload(ConventionPartenaire.partenaire)
        )
    )
    if convention is None:
        raise ErreurMetier(404, "INTROUVABLE", "Convention introuvable.")
    if not peut_voir_convention(convention, utilisateur):
        raise ErreurMetier(403, "RG-09", "Cette convention n’est pas sous votre suivi.")
    return convention


def _mettre_a_jour_retards(
    session: Session,
    engagements: list[Engagement],
    utilisateur: Utilisateur,
) -> None:
    jour = date.today()
    for engagement in engagements:
        if engagement.statut == "REALISE":
            continue
        statut = "EN_RETARD" if engagement.echeance < jour else "A_REALISER"
        if statut != engagement.statut:
            ancien = engagement.statut
            engagement.statut = statut
            session.add(
                JournalModification(
                    utilisateur_id=utilisateur.id,
                    entite="engagement",
                    entite_id=engagement.id,
                    action="MISE_A_JOUR_ECHEANCE",
                    details=json.dumps({"ancienStatut": ancien, "nouveauStatut": statut}),
                )
            )
    session.commit()


def lister(session: Session, utilisateur: Utilisateur) -> list[dict]:
    jour = date.today()
    conventions = session.scalars(
        select(Convention)
        .where(Convention.statut.in_(["ACTIVE", "A_RENOUVELER"]))
        .options(
            selectinload(Convention.partenaires_lies).selectinload(ConventionPartenaire.partenaire),
            selectinload(Convention.type_convention),
        )
    ).all()
    if utilisateur.profil.code == "RESPONSABLE_SUIVI":
        conventions = [c for c in conventions if c.responsable_suivi_id == utilisateur.id]
    elif utilisateur.profil.code != "GESTIONNAIRE":
        conventions = [c for c in conventions if not c.confidentielle]
    ids = [c.id for c in conventions]
    engagements_par_convention: dict[int, list[Engagement]] = {
        identifiant: [] for identifiant in ids
    }
    if ids:
        tous_engagements = session.scalars(
            select(Engagement).where(Engagement.convention_id.in_(ids))
        ).all()
        _mettre_a_jour_retards(session, tous_engagements, utilisateur)
        for engagement in tous_engagements:
            engagements_par_convention[engagement.convention_id].append(engagement)
    resultat = []
    for convention in conventions:
        engagements = engagements_par_convention[convention.id]
        nb_retard = sum(e.statut != "REALISE" and e.echeance < jour for e in engagements)
        resultat.append(
            {
                "convention": convention_json(convention),
                "nbEngagements": len(engagements),
                "nbEnRetard": nb_retard,
            }
        )
    return sorted(resultat, key=lambda item: (-item["nbEnRetard"], item["convention"]["reference"]))


def lister_pour_convention(
    session: Session, convention_id: int, utilisateur: Utilisateur
) -> list[Engagement]:
    _convention_suivie(session, convention_id, utilisateur)
    engagements = list(
        session.scalars(
            select(Engagement)
            .where(Engagement.convention_id == convention_id)
            .order_by(Engagement.echeance)
        ).all()
    )
    _mettre_a_jour_retards(session, engagements, utilisateur)
    return engagements


def creer(
    session: Session, convention_id: int, utilisateur: Utilisateur, donnees: EngagementEntree
) -> Engagement:
    _convention_suivie(session, convention_id, utilisateur)
    partie = donnees.partie_concernee.strip()
    description = donnees.description.strip()
    if not partie or not description:
        raise ErreurMetier(
            422, "VALIDATION", "La partie concernée et la description sont obligatoires."
        )
    statut = "EN_RETARD" if donnees.echeance < date.today() else "A_REALISER"
    engagement = Engagement(
        convention_id=convention_id,
        statut=statut,
        partie_concernee=partie,
        description=description,
        echeance=donnees.echeance,
    )
    session.add(engagement)
    session.flush()
    session.add(
        JournalModification(
            utilisateur_id=utilisateur.id,
            entite="engagement",
            entite_id=engagement.id,
            action="CREATION",
        )
    )
    session.commit()
    session.refresh(engagement)
    return engagement


def marquer_realise(
    session: Session, convention_id: int, utilisateur: Utilisateur, engagement_id: int
) -> Engagement:
    _convention_suivie(session, convention_id, utilisateur)
    engagement = session.scalar(
        select(Engagement).where(
            Engagement.id == engagement_id,
            Engagement.convention_id == convention_id,
        )
    )
    if engagement is None:
        raise ErreurMetier(404, "INTROUVABLE", "Engagement introuvable.")
    engagement.statut = "REALISE"
    session.add(
        JournalModification(
            utilisateur_id=utilisateur.id,
            entite="engagement",
            entite_id=engagement.id,
            action="REALISE",
        )
    )
    session.commit()
    session.refresh(engagement)
    return engagement
