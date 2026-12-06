"""Mise à jour des échéances et renouvellement tacite (RG-05, RG-06)."""

from datetime import date

from sqlalchemy import select

from backend.echeances.modeles.alerte import Alerte
from backend.echeances.modeles.parametre import Parametre
from backend.echeances.services.service_echeances import mettre_a_jour_statuts
from backend.echeances.services.service_notifications import notifier_echeances


def test_rg05_cree_une_alerte_active_une_seule_fois(db_session, jeu):
    db_session.add(Parametre(cle="delaiAlerteJours", valeur="60"))
    convention = jeu["creer_convention"](fin=date(2026, 1, 20), effet=date(2025, 1, 20), duree=12)
    mettre_a_jour_statuts(db_session, date(2026, 1, 1))
    mettre_a_jour_statuts(db_session, date(2026, 1, 1))
    db_session.refresh(convention)
    alertes = db_session.scalars(
        select(Alerte).where(Alerte.convention_id == convention.id, Alerte.etat == "A_TRAITER")
    ).all()
    assert convention.statut == "A_RENOUVELER"
    assert len(alertes) == 1


def test_rg05_convention_non_tacite_expiree_apres_date_de_fin(db_session, jeu):
    convention = jeu["creer_convention"](
        fin=date(2025, 12, 31), effet=date(2025, 1, 1), tacite=False, duree=12
    )
    mettre_a_jour_statuts(db_session, date(2026, 1, 1))
    db_session.refresh(convention)
    assert convention.statut == "EXPIREE"


def test_rg06_renouvellement_tacite_prolonge_jusqua_une_date_future(db_session, jeu):
    convention = jeu["creer_convention"](
        fin=date(2024, 1, 1), effet=date(2023, 1, 1), tacite=True, duree=12
    )
    mettre_a_jour_statuts(db_session, date(2025, 4, 2))
    db_session.refresh(convention)
    assert convention.date_fin == date(2026, 1, 1)
    assert convention.statut == "ACTIVE"


def test_us17_envoie_une_seule_notification_par_echeance(db_session, jeu):
    from backend.echeances.modeles.notification_envoyee import NotificationEnvoyee

    class NotificateurMemoire:
        notifications = []

        def notifier(self, notification):
            self.notifications.append(notification)

    db_session.add(Parametre(cle="delaiAlerteJours", valeur="60"))
    convention = jeu["creer_convention"](fin=date(2026, 2, 15))
    notificateur = NotificateurMemoire()

    premier = notifier_echeances(db_session, notificateur, date(2026, 1, 1))
    second = notifier_echeances(db_session, notificateur, date(2026, 1, 1))

    assert premier["envoyees"] == 1
    assert second["deja_envoyees"] == 1
    assert len(notificateur.notifications) == 1
    assert notificateur.notifications[0].courriel == "responsable@example.test"
    assert notificateur.notifications[0].jours_restants == 45
    assert db_session.query(NotificationEnvoyee).filter_by(convention_id=convention.id).count() == 1


def test_us17_ne_retient_pas_un_envoi_en_echec(db_session, jeu):
    from backend.echeances.modeles.notification_envoyee import NotificationEnvoyee

    class NotificateurEnEchec:
        def notifier(self, _notification):
            raise RuntimeError("SMTP indisponible")

    convention = jeu["creer_convention"](reference="CONV-SMTP-FAIL", fin=date(2026, 2, 15))
    resultat = notifier_echeances(db_session, NotificateurEnEchec(), date(2026, 1, 1))

    assert resultat["echecs"] == 1
    assert db_session.query(NotificationEnvoyee).filter_by(convention_id=convention.id).count() == 0
