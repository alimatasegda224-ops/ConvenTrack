"""Sélection et enregistrement des courriels d'échéance (US-17)."""

from datetime import date, timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from backend.conventions.modeles.convention import Convention
from backend.echeances.modeles.notification_envoyee import NotificationEnvoyee
from backend.echeances.services.notificateurs.notificateur import (
    Notificateur,
    NotificationEcheance,
)

PALIERS_RAPPEL_JOURS = (60, 30, 7)


def notifier_echeances(
    session: Session,
    notificateur: Notificateur,
    aujourd_hui: date | None = None,
) -> dict[str, int]:
    """Envoie les rappels J-60, J-30 et J-7 aux responsables concernés.

    Le palier actif est choisi par fenêtre : 31-60 jours, 8-30 jours et 0-7 jours.
    Ainsi, une exécution quotidienne manquée ne fait pas perdre le prochain rappel.
    L'enregistrement intervient après acceptation par SMTP; un échec est réessayé
    au passage suivant de la tâche.
    """
    jour = aujourd_hui or date.today()
    date_limite = jour + timedelta(days=max(PALIERS_RAPPEL_JOURS))
    conventions = (
        session.scalars(
            select(Convention)
            .where(
                Convention.statut.in_(("ACTIVE", "A_RENOUVELER")),
                Convention.date_fin >= jour,
                Convention.date_fin <= date_limite,
            )
            .options(joinedload(Convention.responsable_suivi))
            .order_by(Convention.date_fin, Convention.id)
        )
        .unique()
        .all()
    )

    resultat = {"envoyees": 0, "deja_envoyees": 0, "echecs": 0}
    for convention in conventions:
        responsable = convention.responsable_suivi
        jours_restants = (convention.date_fin - jour).days
        palier = next(
            palier
            for palier in reversed(PALIERS_RAPPEL_JOURS)
            if jours_restants <= palier
        )
        deja_envoyee = session.scalar(
            select(NotificationEnvoyee.id).where(
                NotificationEnvoyee.convention_id == convention.id,
                NotificationEnvoyee.echeance == convention.date_fin,
                NotificationEnvoyee.destinataire_id == responsable.id,
                NotificationEnvoyee.palier_jours == palier,
            )
        )
        if deja_envoyee is not None:
            resultat["deja_envoyees"] += 1
            continue

        notification = NotificationEcheance(
            convention_id=convention.id,
            reference=convention.reference,
            intitule=convention.intitule,
            date_echeance=convention.date_fin,
            jours_restants=jours_restants,
            destinataire_id=responsable.id,
            courriel=responsable.courriel,
        )
        try:
            destinataire_envoye = notificateur.notifier(notification) or notification.courriel
            session.add(
                NotificationEnvoyee(
                    convention_id=convention.id,
                    echeance=convention.date_fin,
                    destinataire_id=responsable.id,
                    palier_jours=palier,
                    courriel_destinataire=destinataire_envoye,
                )
            )
            session.commit()
            resultat["envoyees"] += 1
        except Exception:
            session.rollback()
            resultat["echecs"] += 1
    return resultat
