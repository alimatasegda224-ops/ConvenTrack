from fastapi import FastAPI

app = FastAPI(
    title="ConvenTrack API",
    description="API de gestion des conventions et partenariats du DCEFC",
    version="1.0.0"
)

@app.get("/")
def accueil():
    return {"message": "Bienvenue sur l'API ConvenTrack"}

@app.get("/health")
def health():
    return {"status": "OK"}