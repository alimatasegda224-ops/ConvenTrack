"""Mise à jour des échéances et renouvellements tacites."""

import json
from datetime import date, datetime

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from backend.commun.dates import ajouter_mois, mois_entre
from backend.comptes.modeles.journal_modification import JournalModification
from backend.conventions.modeles.convention import Convention
from backend.conventions.modeles.convention_partenaire import ConventionPartenaire
from backend.echeances.modeles.parametre import Parametre
from backend.echeances.services.notificateurs.alerte_tableau_de_bord import AlerteTableauDeBord


def delai_alerte(session: Session) -> int:
    parametre = session.get(Parametre, "delaiAlerteJours")
    return max(0, int(parametre.valeur)) if parametre else 60


def mettre_a_jour_statuts(session: Session, aujourd_hui: date | None = None) -> str:
    jour = aujourd_hui or date.today()
    delai = delai_alerte(session)
    notificateur_tableau = AlerteTableauDeBord(session)
    conventions = session.scalars(
        select(Convention).where(Convention.statut.in_(["ACTIVE", "A_RENOUVELER"]))
    ).all()
    for convention in conventions:
        ancien_statut = convention.statut
        ancienne_date_fin = convention.date_fin
        if convention.date_fin < jour:
            if not convention.tacite_reconduction:
                convention.statut = "EXPIREE"
            else:
                duree = convention.duree_mois or mois_entre(
                    convention.date_effet, convention.date_fin
                )
                while convention.date_fin < jour:
                    convention.date_fin = ajouter_mois(convention.date_fin, duree)
        if convention.statut != "EXPIREE":
            convention.statut = (
                "A_RENOUVELER" if (convention.date_fin - jour).days <= delai else "ACTIVE"
            )
        if ancien_statut == "A_RENOUVELER" and convention.statut != "A_RENOUVELER":
            notificateur_tableau.terminer(convention.id)
        if convention.statut == "A_RENOUVELER":
            notificateur_tableau.notifier(convention.id)
        if convention.date_fin != ancienne_date_fin:
            session.add(
                JournalModification(
                    entite="convention",
                    entite_id=convention.id,
                    action="RENOUVELLEMENT_TACITE",
                    details=json.dumps(
                        {
                            "ancienneDateFin": ancienne_date_fin.isoformat(),
                            "nouvelleDateFin": convention.date_fin.isoformat(),
                        }
                    ),
                )
            )
        if ancien_statut != convention.statut:
            session.add(
                JournalModification(
                    entite="convention",
                    entite_id=convention.id,
                    action="MISE_A_JOUR_ECHEANCE",
                    details=json.dumps(
                        {"ancienStatut": ancien_statut, "nouveauStatut": convention.statut}
                    ),
                )
            )
    derniere_maj = datetime.now().replace(microsecond=0).isoformat(timespec="minutes")
    parametre_maj = session.get(Parametre, "derniereMiseAJourEcheances")
    if parametre_maj is None:
        session.add(Parametre(cle="derniereMiseAJourEcheances", valeur=derniere_maj))
    else:
        parametre_maj.valeur = derniere_maj
    session.commit()
    return derniere_maj


def lister_echeances(session: Session) -> dict:
    derniere_maj = mettre_a_jour_statuts(session)
    delai = delai_alerte(session)
    conventions = session.scalars(
        select(Convention)
        .where(Convention.statut.in_(["A_RENOUVELER", "EXPIREE"]))
        .options(
            selectinload(Convention.partenaires_lies).selectinload(ConventionPartenaire.partenaire),
            selectinload(Convention.type_convention),
        )
    ).all()
    a_renouveler = sorted(
        (c for c in conventions if c.statut == "A_RENOUVELER"), key=lambda c: c.date_fin
    )
    expirees = sorted(
        (c for c in conventions if c.statut == "EXPIREE"), key=lambda c: c.date_fin, reverse=True
    )
    from backend.commun.serialisation import convention_json

    return {
        "aRenouveler": [convention_json(c) for c in a_renouveler],
        "expirees": [convention_json(c) for c in expirees],
        "delaiAlerteJours": delai,
        "derniereMiseAJour": derniere_maj,
    }
