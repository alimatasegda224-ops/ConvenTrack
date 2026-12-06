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
from backend.echeances.services.service_echeances import delai_alerte


def notifier_echeances(
    session: Session,
    notificateur: Notificateur,
    aujourd_hui: date | None = None,
) -> dict[str, int]:
    """Envoie au plus un rappel par convention, date de fin et responsable.

    L'enregistrement intervient après acceptation par SMTP. Un échec reste donc
    réessayable au prochain passage de la tâche quotidienne.
    """
    jour = aujourd_hui or date.today()
    date_limite = jour + timedelta(days=delai_alerte(session))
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
        deja_envoyee = session.scalar(
            select(NotificationEnvoyee.id).where(
                NotificationEnvoyee.convention_id == convention.id,
                NotificationEnvoyee.echeance == convention.date_fin,
                NotificationEnvoyee.destinataire_id == responsable.id,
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
            jours_restants=(convention.date_fin - jour).days,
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
                    courriel_destinataire=destinataire_envoye,
                )
            )
            session.commit()
            resultat["envoyees"] += 1
        except Exception:
            session.rollback()
            resultat["echecs"] += 1
    return resultat
