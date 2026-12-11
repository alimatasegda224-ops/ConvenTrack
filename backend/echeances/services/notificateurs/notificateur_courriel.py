"""Envoi des alertes par le serveur SMTP configuré par l'administrateur."""

import smtplib
import ssl
from email.message import EmailMessage

from backend.config.parametres import Parametres, parametres
from backend.echeances.services.notificateurs.notificateur import NotificationEcheance


class SMTPNonConfigure(RuntimeError):
    """L'envoi est demandé sans serveur ou expéditeur SMTP utilisable."""


class NotificateurCourriel:
    def __init__(self, configuration: Parametres = parametres) -> None:
        self.configuration = configuration

    @property
    def est_configure(self) -> bool:
        config = self.configuration
        authentification_complete = bool(config.smtp_utilisateur and config.smtp_mot_de_passe)
        return bool(
            config.smtp_hote
            and (config.smtp_expediteur or config.smtp_utilisateur)
            and (not config.smtp_utilisateur or authentification_complete)
        )

    def notifier(self, notification: NotificationEcheance) -> str:
        if not self.est_configure:
            raise SMTPNonConfigure("Le serveur SMTP ou l'adresse expéditeur n'est pas configuré.")

        config = self.configuration
        message = EmailMessage()
        message["Subject"] = f"Échéance de convention : {notification.reference}"
        message["From"] = config.smtp_expediteur or config.smtp_utilisateur
        destinataire = self.configuration.smtp_destinataire_test or notification.courriel
        message["To"] = destinataire
        message.set_content(
            f"Bonjour,\n\nLa convention {notification.reference} — {notification.intitule} "
            f"arrive à échéance le {notification.date_echeance:%d/%m/%Y}. "
            f"Il reste {notification.jours_restants} jour(s).\n\n"
            "Merci de vérifier les suites à donner dans ConvenTrack."
        )

        if config.smtp_port == 465:
            with smtplib.SMTP_SSL(
                config.smtp_hote,
                config.smtp_port,
                timeout=10,
                context=ssl.create_default_context(),
            ) as serveur:
                self._authentifier(serveur)
                serveur.send_message(message)
            return destinataire

        with smtplib.SMTP(config.smtp_hote, config.smtp_port, timeout=10) as serveur:
            serveur.ehlo()
            if config.smtp_starttls:
                serveur.starttls(context=ssl.create_default_context())
                serveur.ehlo()
            self._authentifier(serveur)
            serveur.send_message(message)
        return destinataire

    def _authentifier(self, serveur: smtplib.SMTP) -> None:
        config = self.configuration
        if config.smtp_utilisateur:
            serveur.login(config.smtp_utilisateur, config.smtp_mot_de_passe)
