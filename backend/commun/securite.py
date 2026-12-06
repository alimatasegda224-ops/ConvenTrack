"""Hashage des mots de passe et session signée stockée en cookie HTTP-only."""

import base64
import hashlib
import hmac
import json
import time
from collections.abc import Callable

import bcrypt
from fastapi import Depends, HTTPException, Request, Response
from sqlalchemy.orm import Session

from backend.commun.base_de_donnees import obtenir_session
from backend.comptes.modeles.utilisateur import Utilisateur
from backend.config.parametres import CLE_JETON, COOKIE_SECURE

NOM_COOKIE = "conventrack_session"
DUREE_SESSION = 8 * 60 * 60


def hacher_mot_de_passe(mot_de_passe: str) -> str:
    return bcrypt.hashpw(mot_de_passe.encode("utf-8"), bcrypt.gensalt()).decode("ascii")


def verifier_mot_de_passe(mot_de_passe: str, empreinte: str) -> bool:
    try:
        return bcrypt.checkpw(mot_de_passe.encode("utf-8"), empreinte.encode("ascii"))
    except (ValueError, TypeError):
        return False


def _signature(message: bytes) -> bytes:
    return hmac.new(CLE_JETON.encode("utf-8"), message, hashlib.sha256).digest()


def creer_jeton(utilisateur_id: int) -> str:
    contenu = json.dumps(
        {"sub": utilisateur_id, "exp": int(time.time()) + DUREE_SESSION}, separators=(",", ":")
    ).encode("utf-8")
    encode = base64.urlsafe_b64encode(contenu).rstrip(b"=")
    return (
        encode.decode("ascii")
        + "."
        + base64.urlsafe_b64encode(_signature(encode)).rstrip(b"=").decode("ascii")
    )


def lire_jeton(jeton: str) -> int | None:
    try:
        encode, signature = jeton.split(".", 1)
        donnees = encode.encode("ascii")
        signe = base64.urlsafe_b64decode(signature + "=" * (-len(signature) % 4))
        if not hmac.compare_digest(_signature(donnees), signe):
            return None
        contenu = json.loads(base64.urlsafe_b64decode(encode + "=" * (-len(encode) % 4)))
        if int(contenu["exp"]) <= int(time.time()):
            return None
        return int(contenu["sub"])
    except (ValueError, KeyError, TypeError, json.JSONDecodeError):
        return None


def definir_cookie_session(reponse: Response, utilisateur_id: int) -> None:
    reponse.set_cookie(
        NOM_COOKIE,
        creer_jeton(utilisateur_id),
        max_age=DUREE_SESSION,
        path="/",
        httponly=True,
        secure=COOKIE_SECURE,
        samesite="strict",
    )


def effacer_cookie_session(reponse: Response) -> None:
    reponse.delete_cookie(NOM_COOKIE, path="/", httponly=True, samesite="strict")


def obtenir_utilisateur_courant(
    requete: Request,
    session: Session = Depends(obtenir_session),
) -> Utilisateur:
    jeton = requete.cookies.get(NOM_COOKIE)
    utilisateur_id = lire_jeton(jeton) if jeton else None
    utilisateur = session.get(Utilisateur, utilisateur_id) if utilisateur_id else None
    if utilisateur is None or not utilisateur.actif:
        raise HTTPException(status_code=401, detail="Session absente ou expirée.")
    return utilisateur


def autoriser(*profils: str) -> Callable:
    def verifier(utilisateur: Utilisateur = Depends(obtenir_utilisateur_courant)) -> Utilisateur:
        if utilisateur.profil.code not in profils:
            raise HTTPException(status_code=403, detail="Accès refusé.")
        return utilisateur

    return verifier
