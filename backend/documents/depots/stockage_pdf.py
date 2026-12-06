"""Stockage privé des PDF, distinct des fichiers statiques du frontend."""

from pathlib import Path
from uuid import uuid4

TAILLE_MAX_PDF = 10 * 1024 * 1024


def valider_pdf(nom_fichier: str, contenu: bytes) -> None:
    if not contenu or not contenu.startswith(b"%PDF-"):
        raise ValueError("Le fichier fourni n’est pas un PDF valide.")
    if len(contenu) > TAILLE_MAX_PDF:
        raise OverflowError("Le PDF dépasse la taille maximale de 10 Mo.")


def stocker(dossier: str | Path, contenu: bytes) -> str:
    racine = Path(dossier).resolve()
    racine.mkdir(parents=True, exist_ok=True)
    nom = f"{uuid4().hex}.pdf"
    chemin = racine / nom
    chemin.write_bytes(contenu)
    return str(chemin)


def supprimer(chemin: str) -> None:
    Path(chemin).unlink(missing_ok=True)
