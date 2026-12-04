"""Paramètres lus depuis les variables d'environnement (.env en développement, jamais commité)."""
import os

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./conventrack_dev.db")
CLE_JETON = os.getenv("CLE_JETON", "")
DOSSIER_PDF = os.getenv("DOSSIER_PDF", "./stockage_pdf")
