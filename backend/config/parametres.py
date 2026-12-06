"""Paramètres chargés depuis l’environnement ou le fichier local .env."""

from pydantic_settings import BaseSettings, SettingsConfigDict


class Parametres(BaseSettings):
    database_url: str = "sqlite:///./conventrack_dev.db"
    cle_jeton: str = "dev-only-change-this-secret"
    dossier_pdf: str = "./stockage_pdf"
    cookie_secure: bool = False
    smtp_hote: str = ""
    smtp_port: int = 587
    smtp_utilisateur: str = ""
    smtp_mot_de_passe: str = ""
    smtp_expediteur: str = ""
    smtp_starttls: bool = True
    smtp_destinataire_test: str = ""
    # Modèle GGUF local (US-09, ExtracteurLlm) ; vide : extraction par les seules règles.
    chemin_modele_ia: str = ""

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")


parametres = Parametres()
DATABASE_URL = parametres.database_url
CLE_JETON = parametres.cle_jeton
DOSSIER_PDF = parametres.dossier_pdf
COOKIE_SECURE = parametres.cookie_secure
SMTP_HOTE = parametres.smtp_hote
SMTP_PORT = parametres.smtp_port
SMTP_UTILISATEUR = parametres.smtp_utilisateur
SMTP_MOT_DE_PASSE = parametres.smtp_mot_de_passe
SMTP_EXPEDITEUR = parametres.smtp_expediteur
SMTP_STARTTLS = parametres.smtp_starttls
SMTP_DESTINATAIRE_TEST = parametres.smtp_destinataire_test
CHEMIN_MODELE_IA = parametres.chemin_modele_ia
