"""Contraintes d'intégrité des alertes exposées dans le tableau de bord."""

from datetime import date

import pytest
from sqlalchemy.exc import IntegrityError

from backend.config.parametres import Parametres
from backend.echeances.modeles.alerte import Alerte
from backend.echeances.services.notificateurs.notificateur import NotificationEcheance
from backend.echeances.services.notificateurs.notificateur_courriel import (
    NotificateurCourriel,
    SMTPNonConfigure,
)


def test_une_alerte_doit_cibler_exactement_une_entite(db_session, jeu):
    convention = jeu["creer_convention"]()
    db_session.add(Alerte(convention_id=convention.id, type="ECHEANCE_CONVENTION"))
    db_session.flush()
    db_session.rollback()
    db_session.add(Alerte(type="SANS_CIBLE"))
    with pytest.raises(IntegrityError):
        db_session.flush()
    db_session.rollback()


def test_notificateur_courriel_utilise_smtp_tls(monkeypatch):
    appels = {}

    class SMTPMemoire:
        def __init__(self, hote, port, timeout):
            appels.update(hote=hote, port=port, timeout=timeout)

        def __enter__(self):
            return self

        def __exit__(self, *_args):
            return None

        def ehlo(self):
            appels["ehlo"] = True

        def starttls(self, context):
            appels["tls"] = context is not None

        def login(self, utilisateur, mot_de_passe):
            appels["login"] = (utilisateur, mot_de_passe)

        def send_message(self, message):
            appels["message"] = message

    monkeypatch.setattr(
        "backend.echeances.services.notificateurs.notificateur_courriel.smtplib.SMTP",
        SMTPMemoire,
    )
    configuration = Parametres(
        smtp_hote="smtp.example.test",
        smtp_port=587,
        smtp_utilisateur="service@example.test",
        smtp_mot_de_passe="secret-test",
        smtp_expediteur="notifications@example.test",
        smtp_starttls=True,
    )
    notification = NotificationEcheance(
        convention_id=1,
        reference="CONV-17",
        intitule="Convention fictive",
        date_echeance=date(2026, 12, 20),
        jours_restants=14,
        destinataire_id=2,
        courriel="responsable@example.test",
    )

    NotificateurCourriel(configuration).notifier(notification)

    assert appels["tls"] is True
    assert appels["login"] == ("service@example.test", "secret-test")
    assert appels["message"]["To"] == "responsable@example.test"
    assert "CONV-17" in appels["message"]["Subject"]


def test_notificateur_courriel_refuse_envoi_sans_configuration():
    configuration = Parametres(smtp_hote="", smtp_expediteur="")
    notification = NotificationEcheance(
        convention_id=1,
        reference="CONV-17",
        intitule="Convention fictive",
        date_echeance=date(2026, 12, 20),
        jours_restants=14,
        destinataire_id=2,
        courriel="responsable@example.test",
    )
    with pytest.raises(SMTPNonConfigure):
        NotificateurCourriel(configuration).notifier(notification)
