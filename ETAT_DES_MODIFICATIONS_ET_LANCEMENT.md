# ConvenTrack — modifications et lancement

Ce document résume les changements réalisés dans le projet et les commandes pour lancer l’application en développement.

## Architecture

ConvenTrack comprend trois modules principaux :

- **Frontend** : React, TypeScript et Vite pour l’interface de gestion.
- **Backend** : API FastAPI en Python, SQLAlchemy et Alembic, avec SQLite pour le développement.
- **IA** : extraction locale de métadonnées depuis les PDF textuels, avec des expressions régulières. Les propositions restent à valider par un gestionnaire.

## Modifications réalisées

### Backend et données

- Mise en place de l’API métier pour les comptes, partenaires, conventions, documents, échéances, suivi et indicateurs.
- Ajout d’Alembic pour versionner et appliquer les migrations de la base.
- Ajout de la configuration `DATABASE_URL`, avec SQLite comme base de développement.
- Déplacement du jeu fictif de démonstration dans `backend/scripts/donnees_fictives.json` et ajout d’un chargeur idempotent. Le frontend de production consomme l’API; ses fixtures de test réutilisent le jeu canonique du backend.
- Utilisation d’adresses réservées `@example.test` pour les comptes fictifs.

### Fonctionnalités métier reliées

- Connexion par cookie de session signé, mots de passe hachés et droits contrôlés par profil (US-01).
- Recherche et création de partenaires, ainsi que leur fiche et leurs conventions (US-03, US-16).
- Création, consultation, modification, recherche et filtrage des conventions; export CSV des résultats (US-04, US-06, US-13).
- Cycle de vie et confidentialité des conventions, dépôt et conservation des versions PDF (US-05, US-07, US-11).
- Échéances, alertes du tableau de bord, calcul du renouvellement tacite et renouvellement avec avenant (US-08, US-15).
- Extraction locale du texte des PDF avec propositions à valider par l’utilisateur (US-09).
- Indicateurs de direction, engagements et activités de suivi (US-10, US-12, US-14).

### US-02 — Gestion des comptes et profils

- L’administration permet de consulter, créer et modifier les comptes, attribuer un profil et activer ou désactiver un compte.
- Les profils sont chargés depuis l’API. L’adresse courriel est validée et unique.
- La désactivation de son propre compte et la suppression de son propre profil administrateur sont refusées.
- L’écran Administration inclut aussi le réglage du délai d’alerte.

### US-04 — Modification des conventions

- Le gestionnaire peut ouvrir une fiche existante en mode modification.
- L’API vérifie notamment l’unicité de la référence, l’existence des partenaires et du type, l’activité du responsable et les règles de cohérence des dates.
- Chaque modification réussie est inscrite au journal avec les anciennes et nouvelles valeurs.

### US-19 — Historique

- L’administration présente les événements récents, avec filtre par entité, date, auteur et détails.
- L’API limite cette consultation au profil Administrateur. L’historique d’une convention reste aussi disponible par convention.

### US-17 — Notifications par courriel

- Une tâche quotidienne actualise les échéances puis envoie au responsable les rappels J-60, J-30 et J-7.
- Chaque palier utilise une fenêtre de rattrapage (31–60, 8–30 et 0–7 jours) : si l'exécution quotidienne manque le jour exact, le rappel est envoyé au prochain passage dans la fenêtre. Un même palier n'est envoyé qu'une fois par date d'échéance et responsable.
- La migration `20261207_us17_paliers` ajoute `palier_jours` au journal des notifications et inclut ce palier dans la clé anti-doublon. Les notifications déjà enregistrées avant la migration sont traitées comme des rappels J-60.
- Les envois réussis sont enregistrés avec le palier et le destinataire effectif. Un échec SMTP n'est pas enregistré et peut être retenté au prochain lancement.
- Le paramètre `delaiAlerteJours` règle la période « À renouveler » du tableau de bord; les paliers de courriels sont fixés à 60, 30 et 7 jours.
- La tâche importe aussi les modèles ORM au démarrage autonome. Cela évite l'erreur SQLAlchemy `TypeConvention` quand elle est lancée par CLI ou cron, sans avoir démarré l'API.
- L'envoi est déclenché par `python -m backend.echeances.taches.tache_quotidienne`. Cette commande doit être planifiée une fois par jour avec cron/cPanel; le README contient un exemple cron.
- La configuration SMTP Gmail et le destinataire temporaire de test sont dans le `.env` local, ignoré par Git. Le mot de passe n’est pas consigné dans ce document.
- Si `SMTP_DESTINATAIRE_TEST` est renseigné, tous les rappels sont redirigés vers cette adresse. S'il est vide, l'adresse du responsable de suivi dans la base est utilisée. Les comptes du jeu fictif ont initialement des adresses `@example.test`; pour les essais, elles peuvent être remplacées dans Administration. Il faut vider la redirection de test avant l'exploitation réelle.
- L'écran Administration distingue l'état SMTP, le mode destinataire de test et la période d'affichage « À renouveler ». La page Échéances rappelle les trois paliers de courriel.

### Planification locale des alertes

- Sur le poste de développement, la tâche est enregistrée dans le crontab utilisateur pour une exécution quotidienne à 7 h, avec la sortie dans `logs/alertes.log` (dossier ignoré par Git).
- Le service système cron a été activé et confirmé actif. Après un redémarrage du poste, vérifier au besoin avec `systemctl is-active cron`.
- Pour lancer la tâche manuellement depuis la racine `ConvenTrack/` : `source .venv/bin/activate`, puis `python -m backend.echeances.taches.tache_quotidienne`. Cette commande envoie les rappels admissibles immédiatement; elle ne sert pas uniquement à vérifier la connexion SMTP.

### US-20 — OCR local des PDF scannés

- Quand l'extraction native fournit trop peu de texte, le lecteur convertit les pages avec Poppler puis appelle Tesseract localement avant l'extracteur de métadonnées.
- Installer sous Debian/Ubuntu `tesseract-ocr`, `tesseract-ocr-fra` et `poppler-utils`. Aucun PDF n'est envoyé à un tiers. Si les outils ou modèles sont absents, l'API signale que le composant local est indisponible.
- Trois fichiers fictifs pour essayer les deux parcours sont disponibles dans `ia/donnees/pdf_tests/` : deux PDF textuels pour US-09 et un PDF image sans couche texte pour US-20. Le README de ce répertoire décrit chaque document.

### US-18 — Classification du type de convention

Cette extension est reportée en attendant de constituer un jeu de conventions suffisamment grand, étiqueté et anonymisé.

## Comptes fictifs existants

Les comptes ci-dessous proviennent de `backend/scripts/donnees_fictives.json`. Ils sont fictifs; les comptes actifs utilisent le mot de passe de démonstration `demo2026`. Le compte `ancien` est désactivé. Le chargeur leur attribue une adresse `identifiant@example.test`.

| Identifiant | Nom affiché | Profil | État |
|---|---|---|---|
| `awa` | Awa Ouattara (fictif) | Gestionnaire | Actif |
| `issouf` | Issouf Sawadogo (fictif) | Responsable de suivi | Actif |
| `mariam` | Mariam Kaboré (fictif) | Direction | Actif |
| `juriste` | Paul Traoré (fictif) | Juriste | Actif |
| `admin` | Compte Admin (fictif) | Administrateur | Actif |
| `ancien` | Compte Désactivé (fictif) | Gestionnaire | Désactivé |
| `fatou` | Fatou Zongo (fictif) | Responsable de suivi | Actif |

## Lancer le backend

Depuis la racine `ConvenTrack/`, dans un terminal. Si le terminal est dans `ConvenTrack/backend/`, remonter d'abord à la racine avec `cd ..` :

```bash
source .venv/bin/activate
uvicorn backend.main:app --reload
```

Si le préfixe `(.venv)` apparaît déjà dans l’invite de commande, l’environnement virtuel est actif et la première commande peut être omise.

L’API répond sur <http://localhost:8000> et sa documentation interactive sur <http://localhost:8000/docs>. Au démarrage, Alembic applique les migrations. La configuration par défaut utilise `conventrack_dev.db` dans le répertoire courant.

Si l’environnement virtuel ou les dépendances n’existent pas encore :

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r backend/requirements.txt -r ia/requirements.txt
```

## Lancer le frontend

Dans un second terminal :

```bash
cd frontend
npm install
npm run dev
```

Vite affiche l’adresse du frontend, généralement <http://localhost:5173>. Son proxy `/api` transmet les requêtes à l’API sur le port 8000.

## Base de démonstration

La base locale du projet contient déjà le jeu fictif. Pour une nouvelle base SQLite vide, depuis la racine `ConvenTrack/`, lancer une seule fois :

```bash
source .venv/bin/activate
python -m backend.scripts.charger_donnees_fictives
```

Le chargeur refuse d’écraser des données métier existantes.

## Configuration SMTP locale

La configuration Gmail est stockée dans `.env`, qui est ignoré par Git. Ne jamais ajouter ce fichier au dépôt. Le destinataire de test détourne tous les rappels; supprimer cette valeur avant d’utiliser la tâche quotidienne avec des données réelles.
