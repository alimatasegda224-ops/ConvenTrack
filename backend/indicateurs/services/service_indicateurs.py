"""Agrégats statistiques sans divulguer de fiches confidentielles."""

from datetime import date

from sqlalchemy import distinct, func, select
from sqlalchemy.orm import Session

from backend.conventions.modeles.convention import Convention
from backend.conventions.modeles.convention_partenaire import ConventionPartenaire
from backend.conventions.modeles.type_convention import TypeConvention
from backend.echeances.services.service_echeances import mettre_a_jour_statuts
from backend.partenaires.modeles.partenaire import Partenaire

STATUTS = ("BROUILLON", "EN_VALIDATION", "ACTIVE", "A_RENOUVELER", "EXPIREE", "RESILIEE")
EN_VIGUEUR = ("ACTIVE", "A_RENOUVELER")


def lire(session: Session) -> dict:
    mettre_a_jour_statuts(session)
    resultats_statut = session.execute(
        select(Convention.statut, func.count(Convention.id)).group_by(Convention.statut)
    ).all()
    par_statut = {statut: 0 for statut in STATUTS}
    par_statut.update({statut: nombre for statut, nombre in resultats_statut})
    resultats_type = session.execute(
        select(TypeConvention.libelle, func.count(Convention.id))
        .join(TypeConvention, Convention.type_id == TypeConvention.id)
        .where(Convention.statut.in_(EN_VIGUEUR))
        .group_by(TypeConvention.libelle)
    ).all()
    par_type = [{"libelle": libelle, "nombre": nombre} for libelle, nombre in resultats_type]
    par_type.sort(key=lambda item: (-item["nombre"], item["libelle"]))
    resultats_pays = session.execute(
        select(Partenaire.pays, func.count(distinct(Convention.id)))
        .select_from(Convention)
        .join(ConventionPartenaire, ConventionPartenaire.convention_id == Convention.id)
        .join(Partenaire, Partenaire.id == ConventionPartenaire.partenaire_id)
        .where(Convention.statut.in_(EN_VIGUEUR))
        .group_by(Partenaire.pays)
    ).all()
    par_pays = [{"libelle": libelle, "nombre": nombre} for libelle, nombre in resultats_pays]
    par_pays.sort(key=lambda item: (-item["nombre"], item["libelle"]))
    nb_partenaires = session.scalar(select(func.count(Partenaire.id))) or 0
    nb_confidentielles = (
        session.scalar(select(func.count(Convention.id)).where(Convention.confidentielle.is_(True)))
        or 0
    )
    return {
        "dateDonnees": date.today().isoformat(),
        "parStatut": par_statut,
        "parType": par_type,
        "parPays": par_pays,
        "nbPartenaires": nb_partenaires,
        "nbConfidentielles": nb_confidentielles,
    }
