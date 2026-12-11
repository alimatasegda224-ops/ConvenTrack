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

## Livrables

Tous les livrables sont rangés dans [`docs/`](docs/README.md), un dossier par livrable. Chaque livrable est aussi repéré dans l'historique Git par un tag (`L1` à `L5`).

| Tag | Livrable | Dossier |
|---|---|---|
| `L1` | Dossier de cadrage agile – Sprint 0 | [`docs/L1`](docs/L1) |
| `L2` | Dossier de conception (UML, MCD/MLD, architecture, maquettes) | [`docs/L2`](docs/L2) |
| `L3` | Rapport de développement – Sprints 1 et 2, support de soutenance | [`docs/L3`](docs/L3) |
| `L4` | Plan et rapport de tests – Sprint 3 | [`docs/L4`](docs/L4) |
| `L5` | Dossier de livraison – Release | [`docs/L5`](docs/L5) |

Pour retrouver le code tel qu'il était à un livrable : `git checkout L3` (par exemple).

## Technologies (ADR-01 du dossier de conception)

| Partie | Choix |
|---|---|
| Frontend | React + TypeScript (Vite), React Router |
| Backend | FastAPI (Python), SQLAlchemy, Alembic, Pydantic |
| Base de données | SQLite en développement (DATABASE_URL) ; migration vers PostgreSQL ou MySQL à confirmer avec la DSI |
| Composant IA | Python : pdfplumber + expressions régulières; OCR local Tesseract/Poppler pour les PDF scannés |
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
docs/           livrables L1 à L5 (un sous-dossier par livrable)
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
# OCR US-20 sous Debian/Ubuntu : sudo apt install tesseract-ocr tesseract-ocr-fra poppler-utils
copy .env.example .env            # puis remplir .env
uvicorn backend.main:app --reload # API sur http://localhost:8000 (documentation : /docs)
python -m backend.scripts.charger_donnees_fictives  # importe le jeu fictif dans SQLite
python -m backend.echeances.taches.tache_quotidienne # actualise les échéances et envoie les alertes
pytest                            # tests backend et IA
```

Frontend :

```bash
cd frontend
npm install
npm run dev                       # interface sur http://localhost:5173 ; /api est relayé vers le port 8000
npm test
```

Le jeu de démonstration canonique est `backend/scripts/donnees_fictives.json`, chargé dans SQLite avec `python -m backend.scripts.charger_donnees_fictives`. L’import est idempotent et refuse une base contenant déjà des données métier. Le frontend appelle ensuite l’API FastAPI via le proxy Vite `/api`. Les comptes de démonstration utilisent le mot de passe `demo2026` ; `ancien` est désactivé. Les secrets backend sont lus depuis `.env`.

La tâche quotidienne actualise les statuts et envoie au responsable un rappel à chacun des paliers J-60, J-30 et J-7. Elle utilise la fenêtre active du palier (31–60, 8–30 et 0–7 jours) pour rattraper un lancement quotidien manqué; chaque palier n'est envoyé qu'une fois par échéance et responsable. Pour automatiser les envois, planifier la commande avec cron/cPanel une fois par jour. Exemple Linux : remplacer `/CHEMIN/ConvenTrack` par le chemin absolu du projet, créer le dossier de journaux puis ajouter la ligne au crontab :

```cron
0 7 * * * cd /CHEMIN/ConvenTrack && /CHEMIN/ConvenTrack/.venv/bin/python -m backend.echeances.taches.tache_quotidienne >> /CHEMIN/ConvenTrack/logs/alertes.log 2>&1
```

Le serveur doit être allumé à l’heure prévue. Le paramètre `delaiAlerteJours` contrôle l'affichage « À renouveler » dans le tableau de bord, pas les trois paliers de courriels. Pour Gmail, utiliser `SMTP_HOTE=smtp.gmail.com`, `SMTP_PORT=587` et `SMTP_STARTTLS=true`, avec l'adresse Gmail comme identifiant et expéditeur. Renseigner le mot de passe applicatif dans `SMTP_MOT_DE_PASSE` du `.env` local; ne pas utiliser le mot de passe normal du compte. Sans configuration SMTP complète, les échéances sont actualisées mais aucun courriel n'est envoyé. `SMTP_DESTINATAIRE_TEST` redirige temporairement tous les rappels vers une adresse de test ; il faut vider cette variable avant l'exploitation réelle. Les adresses des comptes fictifs utilisent le domaine réservé `example.test`.

L'écran Administration (profil `ADMINISTRATEUR`) gère les comptes et profils, le délai des échéances et la consultation du journal d'audit. La modification d'une convention se fait depuis sa fiche par le profil `GESTIONNAIRE`; chaque modification réussie est journalisée avec les anciennes et nouvelles valeurs.

L'extraction US-09 traite d'abord le texte natif des PDF. Si le PDF est scanné, US-20 tente un OCR local avec `pdftoppm` (Poppler) et Tesseract, modèles `fra` et `eng`. Ces outils système ne sont pas installés par `pip`; sans eux, l'API indique que le composant local est indisponible. Aucun PDF n'est transmis à un service externe.

## Règles de travail

- `main` contient toujours une version qui fonctionne : on n'y pousse jamais directement.
- Une branche par story (`feature/US-xx-description`), une Pull Request relue par un autre membre.
- Messages de commit : `feat: …`, `fix: …`, `test: …`, `docs: …` en citant la story.
- Aucun mot de passe, fichier `.env`, `node_modules` ni environnement virtuel dans le dépôt.
