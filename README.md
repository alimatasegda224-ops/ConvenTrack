# ConvenTrack – Gestion des conventions et partenariats

Projet universitaire – 2iE – IIAA751 Projet logiciel – Groupe B

## Présentation

ConvenTrack est une application web destinée à faciliter la gestion, le suivi et l'archivage des conventions et partenariats de la DCEFC.

## Membres de l'équipe

- SEGDA R. Alimata Saadia – Chef de projet
- NIKIEMA K. S. Aaron
- PODA S. R. Jordy

## Suivi du projet

- Tableau Scrum : https://github.com/users/alimatasegda224-ops/projects/2
- Dépôt GitHub : https://github.com/alimatasegda224-ops/ConvenTrack

## Documentation

- Dossier de cadrage (L1) : `docs/Dossier_Cadrage_Agile_ConvenTrack_GroupeB_v2.docx`
- Questions d'entretien : `docs/Questions_Entretiens.txt`
- Répartition des tâches : `docs/Repartitions des taches.txt`

## Technologies (ADR-01 du dossier de conception)

| Partie | Choix |
|---|---|
| Frontend | React + TypeScript (Vite), React Router |
| Backend | FastAPI (Python), SQLAlchemy, Alembic, Pydantic |
| Base de données | MySQL / MariaDB |
| Composant IA | Python : pdfplumber + expressions régulières (spaCy en option) |
| Tests | pytest, Vitest + React Testing Library, Playwright |
| Qualité | Ruff, ESLint, Prettier, pre-commit, GitHub Actions |

## Structure du dépôt

```text
backend/        API FastAPI : un dossier par module métier
                (comptes, partenaires, conventions, documents, echeances, suivi, indicateurs),
                chacun découpé en controleurs/, services/, depots/, modeles/, tests/
frontend/       interface React + TypeScript : pages/ (une par maquette M1 à M5), composants/, api/
ia/             composant IA autonome : lecteur PDF, extracteurs, PDF fictifs, test de l'objectif O4
tests/          tests d'intégration, de bout en bout et de performance
scripts/        installation, tâche de nuit des échéances, sauvegarde, données fictives
docs/           livrables et diagrammes
```

## Prérequis

- Python 3.12 ou plus
- Node.js 22 ou plus

## Installation et lancement en développement

Backend et composant IA (depuis la racine du dépôt) :

```bash
python -m venv .venv
.venv\Scripts\activate            # Windows ; sous Linux : source .venv/bin/activate
pip install -r backend/requirements.txt -r ia/requirements.txt
copy .env.example .env            # puis remplir .env
uvicorn backend.main:app --reload # API sur http://localhost:8000 (documentation : /docs)
pytest                            # tests backend et IA
```

Frontend :

```bash
cd frontend
npm install
npm run dev                       # interface sur http://localhost:5173 ; /api est relayé vers le port 8000
npm test
```

Tant que le backend n'est pas prêt, le frontend utilise les données fictives de `frontend/src/donnees/`
(variable `VITE_DONNEES_FICTIVES`, voir `frontend/.env.example`).

## Règles de travail

- `main` contient toujours une version qui fonctionne : on n'y pousse jamais directement.
- Une branche par story (`feature/US-xx-description`), une Pull Request relue par un autre membre.
- Messages de commit : `feat: …`, `fix: …`, `test: …`, `docs: …` en citant la story.
- Aucun mot de passe, fichier `.env`, `node_modules` ni environnement virtuel dans le dépôt.
