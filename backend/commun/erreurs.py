"""Erreurs métier uniformisées en JSON pour le frontend."""

from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse


class ErreurMetier(Exception):
    def __init__(
        self,
        statut: int,
        code: str,
        message: str,
        champs: list[str] | None = None,
        id_existant: int | None = None,
    ):
        super().__init__(message)
        self.statut = statut
        self.code = code
        self.message = message
        self.champs = champs
        self.id_existant = id_existant


def installer_gestion_erreurs(app: FastAPI) -> None:
    @app.exception_handler(ErreurMetier)
    async def erreur_metier(request: Request, exc: ErreurMetier) -> JSONResponse:
        contenu: dict[str, object] = {"code": exc.code, "message": exc.message}
        if exc.champs is not None:
            contenu["champs"] = exc.champs
        if exc.id_existant is not None:
            contenu["idExistant"] = exc.id_existant
        return JSONResponse(status_code=exc.statut, content=contenu)

    @app.exception_handler(HTTPException)
    async def erreur_http(request: Request, exc: HTTPException) -> JSONResponse:
        codes = {401: "AUTH", 403: "ACCES_REFUSE", 404: "INTROUVABLE"}
        message = (
            exc.detail if isinstance(exc.detail, str) else "La requête ne peut pas être traitée."
        )
        return JSONResponse(
            status_code=exc.status_code,
            content={
                "code": codes.get(exc.status_code, "REQUETE_REFUSEE"),
                "message": message,
            },
        )

    @app.exception_handler(RequestValidationError)
    async def erreur_validation(request: Request, exc: RequestValidationError) -> JSONResponse:
        champs = [str(erreur["loc"][-1]) for erreur in exc.errors() if erreur.get("loc")]
        return JSONResponse(
            status_code=422,
            content={
                "code": "VALIDATION",
                "message": "Les données envoyées sont invalides.",
                "champs": champs,
            },
        )
