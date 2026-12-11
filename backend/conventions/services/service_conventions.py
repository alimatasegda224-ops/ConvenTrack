"""Cas d’usage du registre des conventions et filtres de visibilité."""

import json

from sqlalchemy import delete, func, or_, select
from sqlalchemy.orm import Session, selectinload

from backend.commun.dates import ajouter_mois
from backend.commun.erreurs import ErreurMetier
from backend.commun.serialisation import convention_json
from backend.comptes.modeles.journal_modification import JournalModification
from backend.comptes.modeles.profil import Profil
from backend.comptes.modeles.utilisateur import Utilisateur
from backend.conventions.modeles.convention import Convention
from backend.conventions.modeles.convention_partenaire import ConventionPartenaire
from backend.conventions.modeles.schemas import ConventionEntree, ConventionModificationEntree
from backend.conventions.modeles.type_convention import TypeConvention
from backend.partenaires.modeles.partenaire import Partenaire


def _requete_visible(utilisateur: Utilisateur):
    requete = select(Convention)
    if utilisateur.profil.code == "RESPONSABLE_SUIVI":
        requete = requete.where(Convention.responsable_suivi_id == utilisateur.id)
    elif utilisateur.profil.code != "GESTIONNAIRE":
        requete = requete.where(Convention.confidentielle.is_(False))
    return requete


def _requete_filtree(
    utilisateur: Utilisateur,
    q: str | None = None,
    statut: str | None = None,
    type_convention: str | None = None,
    pays: str | None = None,
):
    requete = _requete_visible(utilisateur)
    if statut:
        requete = requete.where(Convention.statut == statut)
    if type_convention:
        requete = requete.where(
            Convention.type_convention.has(TypeConvention.libelle == type_convention)
        )
    if pays:
        requete = requete.where(
            Convention.partenaires_lies.any(
                ConventionPartenaire.partenaire.has(Partenaire.pays == pays)
            )
        )
    if q and q.strip():
        motif = f"%{q.strip()}%"
        requete = requete.where(
            or_(
                Convention.reference.ilike(motif),
                Convention.intitule.ilike(motif),
                Convention.partenaires_lies.any(
                    ConventionPartenaire.partenaire.has(Partenaire.nom.ilike(motif))
                ),
            )
        )
    return requete


def filtrer(
    session: Session,
    utilisateur: Utilisateur,
    q: str | None = None,
    statut: str | None = None,
    type_convention: str | None = None,
    pays: str | None = None,
) -> list[Convention]:
    requete = _requete_filtree(utilisateur, q, statut, type_convention, pays)
    return list(
        session.scalars(
            requete.options(
                selectinload(Convention.partenaires_lies).selectinload(
                    ConventionPartenaire.partenaire
                ),
                selectinload(Convention.type_convention),
            ).order_by(Convention.reference)
        ).all()
    )


def lister(
    session: Session,
    utilisateur: Utilisateur,
    q: str | None,
    statut: str | None,
    type_convention: str | None,
    pays: str | None,
    page: int,
    taille: int = 20,
) -> dict:
    requete = _requete_filtree(utilisateur, q, statut, type_convention, pays)
    total = session.scalar(select(func.count()).select_from(requete.order_by(None).subquery())) or 0
    elements = session.scalars(
        requete.options(
            selectinload(Convention.partenaires_lies).selectinload(ConventionPartenaire.partenaire),
            selectinload(Convention.type_convention),
        )
        .order_by(Convention.reference)
        .offset((page - 1) * taille)
        .limit(taille)
    ).all()
    return {
        "elements": [convention_json(c) for c in elements],
        "total": total,
        "page": page,
    }


def lire(session: Session, utilisateur: Utilisateur, convention_id: int) -> Convention:
    convention = session.scalar(
        _requete_visible(utilisateur)
        .where(Convention.id == convention_id)
        .options(
            selectinload(Convention.partenaires_lies).selectinload(ConventionPartenaire.partenaire),
            selectinload(Convention.versions),
            selectinload(Convention.type_convention),
        )
    )
    if convention is None:
        raise ErreurMetier(404, "INTROUVABLE", "Convention introuvable.")
    return convention


def creer(session: Session, utilisateur: Utilisateur, donnees: ConventionEntree) -> Convention:
    reference = donnees.reference.strip()
    intitule = donnees.intitule.strip()
    if not reference or not intitule or not donnees.type.strip():
        raise ErreurMetier(422, "VALIDATION", "Référence, intitulé et type sont obligatoires.")
    if session.scalar(select(Convention.id).where(Convention.reference == reference)) is not None:
        raise ErreurMetier(
            422, "REFERENCE_EXISTANTE", "Cette référence existe déjà.", ["reference"]
        )
    responsable = session.scalar(
        select(Utilisateur)
        .join(Utilisateur.profil)
        .where(
            Utilisateur.id == donnees.responsable_suivi_id,
            Profil.code == "RESPONSABLE_SUIVI",
            Utilisateur.actif.is_(True),
        )
    )
    if responsable is None:
        raise ErreurMetier(
            422,
            "RESPONSABLE_INVALIDE",
            "Le responsable de suivi est introuvable ou inactif.",
            ["responsableSuiviId"],
        )
    partenaires = list(
        session.scalars(
            select(Partenaire).where(Partenaire.id.in_(set(donnees.partenaire_ids)))
        ).all()
    )
    if len(partenaires) != len(set(donnees.partenaire_ids)):
        raise ErreurMetier(
            422,
            "PARTENAIRE_INTROUVABLE",
            "Un partenaire sélectionné est introuvable.",
            ["partenaireIds"],
        )
    type_lu = session.scalar(select(TypeConvention).where(TypeConvention.libelle == donnees.type))
    if type_lu is None:
        raise ErreurMetier(
            422, "TYPE_INVALIDE", "Le type de convention sélectionné est inconnu.", ["type"]
        )
    if donnees.duree_mois is not None:
        date_fin_calculee = ajouter_mois(donnees.date_effet, donnees.duree_mois)
        if donnees.date_fin != date_fin_calculee:
            raise ErreurMetier(
                422,
                "RG-02",
                "La date de fin ne correspond pas à la durée et à la date d’effet.",
                ["dateFin", "dureeMois"],
            )
    convention = Convention(
        reference=reference,
        intitule=intitule,
        objet=donnees.objet,
        type_id=type_lu.id,
        date_signature=donnees.date_signature,
        date_effet=donnees.date_effet,
        duree_mois=donnees.duree_mois,
        date_fin=donnees.date_fin,
        tacite_reconduction=donnees.tacite_reconduction,
        confidentielle=donnees.confidentielle,
        statut="BROUILLON",
        responsable_suivi_id=responsable.id,
    )
    session.add(convention)
    session.flush()
    for partenaire in partenaires:
        session.add(ConventionPartenaire(convention_id=convention.id, partenaire_id=partenaire.id))
    session.add(
        JournalModification(
            utilisateur_id=utilisateur.id,
            entite="convention",
            entite_id=convention.id,
            action="CREATION",
            details=json.dumps({"reference": convention.reference}, ensure_ascii=False),
        )
    )
    session.commit()
    session.refresh(convention)
    return convention


def modifier(
    session: Session,
    acteur: Utilisateur,
    convention_id: int,
    donnees: ConventionModificationEntree,
) -> Convention:
    convention = session.scalar(
        select(Convention)
        .where(Convention.id == convention_id)
        .options(selectinload(Convention.partenaires_lies))
    )
    if convention is None:
        raise ErreurMetier(404, "INTROUVABLE", "Convention introuvable.")

    reference = donnees.reference.strip()
    intitule = donnees.intitule.strip()
    if not reference or not intitule or not donnees.type.strip():
        raise ErreurMetier(422, "VALIDATION", "Référence, intitulé et type sont obligatoires.")
    reference_existante = session.scalar(
        select(Convention.id).where(
            func.lower(Convention.reference) == reference.lower(), Convention.id != convention.id
        )
    )
    if reference_existante is not None:
        raise ErreurMetier(
            409, "REFERENCE_EXISTANTE", "Cette référence est déjà utilisée.", ["reference"]
        )

    responsable = session.scalar(
        select(Utilisateur)
        .join(Utilisateur.profil)
        .where(
            Utilisateur.id == donnees.responsable_suivi_id,
            Profil.code == "RESPONSABLE_SUIVI",
            Utilisateur.actif.is_(True),
        )
    )
    if responsable is None:
        raise ErreurMetier(
            422,
            "RESPONSABLE_INVALIDE",
            "Le responsable de suivi est introuvable ou inactif.",
            ["responsableSuiviId"],
        )

    partenaires_ids = set(donnees.partenaire_ids)
    partenaires = list(
        session.scalars(select(Partenaire).where(Partenaire.id.in_(partenaires_ids)))
    )
    if len(partenaires) != len(partenaires_ids):
        raise ErreurMetier(
            422,
            "PARTENAIRE_INTROUVABLE",
            "Un partenaire sélectionné est introuvable.",
            ["partenaireIds"],
        )
    type_lu = session.scalar(select(TypeConvention).where(TypeConvention.libelle == donnees.type))
    if type_lu is None:
        raise ErreurMetier(
            422, "TYPE_INVALIDE", "Le type de convention sélectionné est inconnu.", ["type"]
        )
    if donnees.duree_mois is not None and not donnees.tacite_reconduction:
        date_fin_calculee = ajouter_mois(donnees.date_effet, donnees.duree_mois)
        if donnees.date_fin != date_fin_calculee:
            raise ErreurMetier(
                422,
                "RG-02",
                "La date de fin ne correspond pas à la durée et à la date d’effet.",
                ["dateFin", "dureeMois"],
            )

    anciennes_valeurs = {
        "reference": convention.reference,
        "intitule": convention.intitule,
        "objet": convention.objet,
        "type": convention.type_convention.libelle,
        "dateSignature": convention.date_signature.isoformat()
        if convention.date_signature
        else None,
        "dateEffet": convention.date_effet.isoformat(),
        "dureeMois": convention.duree_mois,
        "dateFin": convention.date_fin.isoformat(),
        "taciteReconduction": convention.tacite_reconduction,
        "confidentielle": convention.confidentielle,
        "responsableSuiviId": convention.responsable_suivi_id,
        "partenaireIds": sorted(lien.partenaire_id for lien in convention.partenaires_lies),
    }
    nouvelles_valeurs = {
        "reference": reference,
        "intitule": intitule,
        "objet": donnees.objet.strip() if donnees.objet else None,
        "type": type_lu.libelle,
        "dateSignature": donnees.date_signature.isoformat() if donnees.date_signature else None,
        "dateEffet": donnees.date_effet.isoformat(),
        "dureeMois": donnees.duree_mois,
        "dateFin": donnees.date_fin.isoformat(),
        "taciteReconduction": donnees.tacite_reconduction,
        "confidentielle": donnees.confidentielle,
        "responsableSuiviId": responsable.id,
        "partenaireIds": sorted(p.id for p in partenaires),
    }
    changements = {
        cle: {"ancien": anciennes_valeurs[cle], "nouveau": nouvelle}
        for cle, nouvelle in nouvelles_valeurs.items()
        if anciennes_valeurs[cle] != nouvelle
    }
    if not changements:
        return convention

    convention.reference = reference
    convention.intitule = intitule
    convention.objet = nouvelles_valeurs["objet"]
    convention.type_convention = type_lu
    convention.date_signature = donnees.date_signature
    convention.date_effet = donnees.date_effet
    convention.duree_mois = donnees.duree_mois
    convention.date_fin = donnees.date_fin
    convention.tacite_reconduction = donnees.tacite_reconduction
    convention.confidentielle = donnees.confidentielle
    convention.responsable_suivi_id = responsable.id
    session.execute(
        delete(ConventionPartenaire).where(ConventionPartenaire.convention_id == convention.id)
    )
    session.expire(convention, ["partenaires_lies"])
    for partenaire in partenaires:
        session.add(ConventionPartenaire(convention_id=convention.id, partenaire_id=partenaire.id))
    session.add(
        JournalModification(
            utilisateur_id=acteur.id,
            entite="convention",
            entite_id=convention.id,
            action="MODIFICATION",
            details=json.dumps(changements, ensure_ascii=False),
        )
    )
    session.commit()
    session.refresh(convention)
    return convention
