"""LecteurPdf : extraction du texte d'un PDF, page par page (pdfplumber)."""

import io
import shutil
import subprocess
import tempfile
from pathlib import Path
from typing import BinaryIO

SEUIL_TEXTE_MINIMUM = 50  # en dessous : PDF scanné, saisie manuelle (scénario 2 de US-09)


class TexteNonLisible(Exception):
    """Presque pas de texte (PDF scanné) : erreur TEXTE_NON_LISIBLE, réponse 422."""


class PdfInvalide(Exception):
    """Le fichier n'est pas un PDF lisible : réponse 422."""


class OcrIndisponible(RuntimeError):
    """Les outils OCR locaux requis ne sont pas installés."""


class LecteurPdf:
    def lire_texte(self, source: str | Path | bytes | BinaryIO) -> str:
        """Renvoie le texte du PDF ; lève TexteNonLisible s'il est trop court.

        La source est un chemin, le contenu du fichier (bytes) ou un fichier ouvert :
        le service n'a pas besoin d'écrire le PDF sur le disque pour l'analyser.
        Traitement local : rien n'est envoyé à l'extérieur (ENF-02).
        """
        try:
            import pdfplumber
        except ImportError as erreur:  # dépendance du composant : ia/requirements.txt
            raise RuntimeError(
                "pdfplumber est requis : pip install -r ia/requirements.txt"
            ) from erreur

        flux = io.BytesIO(source) if isinstance(source, bytes) else source
        try:
            with pdfplumber.open(flux) as pdf:
                pages = [page.extract_text() or "" for page in pdf.pages]
        except Exception as erreur:  # pdfminer lève plusieurs types selon le défaut du fichier
            raise PdfInvalide("Le fichier n'est pas un PDF lisible.") from erreur

        texte = "\n\n".join(pages)
        if len(texte.strip()) < SEUIL_TEXTE_MINIMUM:
            # US-20 : OCR local en recours pour les PDF scannés. Les images et le
            # document restent dans un répertoire temporaire local.
            contenu = (
                source
                if isinstance(source, bytes)
                else flux.getvalue()
                if isinstance(flux, io.BytesIO)
                else None
            )
            if contenu is None:
                try:
                    chemin = Path(source)  # type: ignore[arg-type]
                    contenu = chemin.read_bytes()
                except (TypeError, OSError):
                    contenu = None
            if contenu is not None:
                texte = self._ocr_local(contenu)
            if len(texte.strip()) < SEUIL_TEXTE_MINIMUM:
                raise TexteNonLisible("Texte non lisible : saisie manuelle")
        return texte

    def _ocr_local(self, contenu: bytes) -> str:
        convertisseur = shutil.which("pdftoppm")
        moteur = shutil.which("tesseract")
        if not convertisseur or not moteur:
            raise OcrIndisponible(
                "L’OCR local nécessite Poppler (pdftoppm) et Tesseract avec le modèle français."
            )
        pages: list[str] = []
        try:
            with tempfile.TemporaryDirectory(prefix="conventrack-ocr-") as dossier:
                dossier_path = Path(dossier)
                pdf_path = dossier_path / "document.pdf"
                pdf_path.write_bytes(contenu)
                prefixe = dossier_path / "page"
                subprocess.run(
                    [convertisseur, "-r", "200", "-png", str(pdf_path), str(prefixe)],
                    check=True,
                    capture_output=True,
                    timeout=90,
                )
                for image in sorted(dossier_path.glob("page-*.png")):
                    resultat = subprocess.run(
                        [moteur, str(image), "stdout", "-l", "fra+eng"],
                        check=True,
                        capture_output=True,
                        text=True,
                        timeout=60,
                    )
                    pages.append(resultat.stdout)
        except (OSError, subprocess.SubprocessError) as erreur:
            raise OcrIndisponible("L’OCR local n’a pas pu traiter ce document.") from erreur
        return "\n\n".join(pages)
