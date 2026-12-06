# Rapport de vérification des fonctionnalités — ConvenTrack

Date : 06/12/2026, branche `Jordy-Poda` (dernier commit `8908a0b`).
Méthode : application réelle en marche (backend uvicorn sur `:8000`, frontend Vite sur `:5173`, déjà lancés
par l'utilisateur), navigateur intégré, contrôle des codes HTTP dans l'onglet réseau et de la console.
En plus, une **matrice des droits** a été jouée directement sur l'API pour les 7 comptes fictifs
(34 routes chacun ; les écritures interdites ont été envoyées avec un corps vide : une route autorisée répond
422 sans rien écrire, une route interdite répond 403).
Aucun fichier de code n'a été modifié ; rien n'a été commité.

Légende : **OK** conforme · **KO** non conforme · **Partiel** fonctionne en partie ou écart à confirmer.

---

## 1. Rôles et comptes

| Compte | Profil | Menus attendus (`frontend/src/session/droits.ts`) | Page d'accueil |
|---|---|---|---|
| `awa` | Gestionnaire DCEFC | Échéances, Conventions, Partenaires, Engagements, Indicateurs | `/echeances` |
| `issouf` | Responsable de suivi | Engagements, Conventions, Partenaires | `/engagements` |
| `fatou` | Responsable de suivi | idem | `/engagements` |
| `juriste` | Juriste | Conventions, Partenaires | `/conventions` |
| `mariam` | Direction | Indicateurs | `/indicateurs` |
| `admin` | Administrateur | Administration | `/administration` |
| `ancien` | Gestionnaire, **désactivé** | — (connexion refusée) | — |

## 2. Matrice des droits API (codes HTTP constatés)

| Route | awa | issouf | fatou | juriste | mariam | admin |
|---|---|---|---|---|---|---|
| `GET /api/conventions` | 200 (30 au départ) | 200 (15) | 200 (15) | 200 (27 : sans les 3 confidentielles) | 403 | 403 |
| `GET /api/conventions/export` | 200 | 200 | 200 | 200 | 403 | 403 |
| `GET /api/conventions/3` (confidentielle, suivie par Fatou) | 200 | 404 | 200 | 404 | 403 | 403 |
| `GET /api/conventions/15` (confidentielle, suivie par Issouf) | 200 | 200 | 404 | 404 | 403 | 403 |
| `PUT /api/conventions/1`, `POST /api/conventions`, `PATCH …/statut`, `PATCH …/confidentialite`, `POST …/extraction`, `POST /api/partenaires` | autorisé (422 corps vide) | 403 | 403 | 403 | 403 | 403 |
| `GET /api/conventions/1/documents/1` | 200 | 200 | 404 | 200 | 403 | 403 |
| `GET /api/partenaires`, `GET /api/partenaires/1` | 200 | 200 | 200 | 200 | 403 | 403 |
| `GET /api/alertes/echeances` | 200 | 403 | 403 | 403 | 403 | 403 |
| `GET /api/suivi` | 200 | 200 | 200 | 403 | 403 | 403 |
| `GET/POST /api/conventions/1/engagements` (conv. d'Issouf) | 200 / autorisé | 200 / autorisé | 403 / 403 (RG-09) | 403 | 403 | 403 |
| `GET /api/indicateurs` | 200 | 403 | 403 | 403 | 200 | 403 |
| `GET /api/utilisateurs` | 403 | 403 | 403 | 403 | 403 | 200 |
| `GET /api/utilisateurs?profil=RESPONSABLE_SUIVI` | 200 | **403** | **403** | **403** | 403 | 200 |
| `GET /api/profils`, `POST /api/utilisateurs`, `GET /api/historique`, `GET /api/conventions/1/historique`, paramètres, statut SMTP | 403 | 403 | 403 | 403 | 403 | 200 / autorisé |
| `GET /items`, `GET /users` | 404 | 404 | 404 | 404 | 404 | 404 |
| Session après déconnexion | 401 | 401 | 401 | 401 | 401 | 401 |

Sans session : `GET /api/auth/session`, `/api/conventions`, `/api/indicateurs` → 401. Mauvais mot de passe → 401
« Identifiant ou mot de passe incorrect ». Compte `ancien` → 401, même message.

Les routes de démonstration `/items` et `/users` signalées dans `MODIFICATIONS_DEPUIS_FUSION_BACKEND.md` §4
n'existent plus (404) : ce point du document est périmé.

---

## 3. Résultats par rôle

### 3.1 Gestionnaire — `awa`

| Fonctionnalité | Attendu | Constaté | Résultat |
|---|---|---|---|
| Connexion | Accès à `/echeances` | `POST /api/auth/connexion` 200, arrivée sur Échéances, 5 menus | OK |
| Échéances / alertes | Listes « À renouveler » et « Expirées », délai d'alerte | À renouveler (5), Expirées (5), frise 90 jours, délai 60 j, texte sur les rappels courriel | OK |
| Renouvellement avec avenant (US-15) | Nouvelle date de fin + PDF, refus si date pas postérieure (RG-07) | API : date antérieure → 422 RG-07 ; date valide → 200, statut ACTIVE, PDF ajouté en version. Formulaire présent sur Échéances (non soumis par l'interface pour ne pas toucher aux données de démo) | OK |
| Avenant sur convention résiliée | Refusé (RG-04 : RÉSILIÉE est un état final) | **Accepté** : la convention repasse en ACTIVE (anomalie A2) | KO |
| Liste des conventions | 30 conventions, tri par date de fin, pagination 20/page | 30 trouvées, 2 pages | OK |
| Recherche plein texte | Filtre par référence / intitulé / partenaire | « Delta » → 4 conventions de l'Agence Delta | OK |
| Filtres type / pays / statut | Présents | Présents ; filtre statut ACTIVE testé via l'export (cohérent avec les indicateurs) | OK |
| Export CSV (US-13) | Fichier CSV des résultats filtrés | 200, `text/csv`, en-tête + lignes, séparateur `;` | OK |
| Fiche convention | Informations, circuit, documents | Affichée ; boutons Modifier, Confidentialité, Circuit | OK |
| Création avec import PDF + IA (US-09) | Champs proposés et marqués, saisie vérifiée | `val_01_accord_universitaire.pdf` : 200 après **≈ 140 s** (1er appel, chargement du modèle). Référence, intitulé, objet, type, dates, durée 48 mois, tacite reconduction, responsable remplis et marqués « proposé par l'IA » avec passages numérotés ; avertissement « Deux lectures possibles » pour l'objet ; partenaire « Université Saaba-Nord » signalé comme non trouvé | OK |
| API disponible pendant l'extraction | Pas de gel du serveur | `GET /api/sante` répond en < 50 ms pendant l'analyse | OK |
| Enregistrement en brouillon | 201 + PDF déposé en v1 | `POST /api/conventions` 201, `POST …/documents` 201, fiche id 31 au statut Brouillon | OK |
| Date de fin calculée (RG-02) | Cohérente avec les données existantes | 01/09/2026 + 48 mois → **01/09/2030** ; les conventions du jeu fictif finissent la veille (ex. 10/01/2022 + 60 mois → 09/01/2027) (anomalie A6) | Partiel |
| Modification de fiche (US-04) | Enregistrée et journalisée | `PUT` 200, message « modifications enregistrées », entrée MODIFICATION avec ancienne/nouvelle valeur dans l'historique | OK |
| Circuit : Brouillon → En validation | Bouton « Soumettre à validation » | `PATCH …/statut` 200 | OK |
| Circuit : En validation → Brouillon | Bouton « Renvoyer en brouillon » | 200 | OK |
| Circuit : En validation → Active avec PDF | Bouton « Enregistrer la signature » | 200, puis seul « Résilier » est proposé | OK |
| RG-03 dans l'interface (sans PDF) | Activation bloquée | CONV-2026-005 sans PDF : message « Déposer d'abord le document signé », aucune requête envoyée | OK |
| RG-03 côté API | Activation refusée sans PDF | `PATCH /api/conventions/32/statut {ACTIVE}` → **200** sur une convention sans aucune version (anomalie A1) | KO |
| Confidentialité | Basculer avec confirmation | Boîte de confirmation, `PATCH …/confidentialite` 200, bouton devient « Lever la confidentialité » ; la convention disparaît bien pour Fatou et le juriste | OK |
| Dépôt d'une nouvelle version PDF | v2 conservée, v1 non supprimable | v2 déposée (201), « Désigner comme référence (v2) » proposé, aucun bouton de suppression | OK |
| Refus d'un fichier non PDF | Message | « Seuls les fichiers PDF sont acceptés. », bouton désactivé | OK |
| Consulter / télécharger un PDF déposé | Lien depuis la fiche | **Aucun lien** : le nom du fichier n'est pas cliquable ; l'API `GET …/documents/{n}` fonctionne (200, `application/pdf`) (anomalie A3) | KO |
| Partenaires : liste, recherche, fiche | Fiche avec conventions et contacts | 10 partenaires, fiche avec ses conventions | OK |
| Création de partenaire (US-03) | Détection des doublons dans le pays | Doublon → 409 + choix « Voir sa fiche / Créer quand même / Modifier la saisie » ; création valide → fiche id 11 | OK |
| Modification d'un partenaire | — | Aucune route ni écran (non demandé dans les US lues) | — |
| Engagements : liste des conventions suivies | Conventions en cours, retards | 19 conventions, « 2 engagements en retard », filtre « En retard seulement » | OK |
| Ajouter un engagement | 201, statut calculé | Échéance passée → affiché « En retard » | OK |
| Marquer un engagement réalisé | Avec annulation possible | Délai d'annulation puis `PATCH` 200, « Réalisé » | OK |
| Enregistrer une activité | 201, liste des activités | Type, date, description, bénéficiaires ; `POST` 201 | OK |
| Indicateurs | Tableau de bord | 20 en vigueur, 15 actives, 5 à renouveler, 11 partenaires, répartition par statut / type / pays, confidentielles comptées non détaillées | OK |
| Administration | Interdite | Page « Accès refusé » | OK |
| Déconnexion | Retour à la connexion, session 401 | OK (testé sur chaque compte) | OK |
| Session expirée en cours de navigation | Retour à la connexion | Après suppression du cookie, la navigation interne affiche « 0 conventions » avec Awa toujours connectée ; le retour à la connexion ne se fait qu'au rechargement de la page (anomalie A4) | Partiel |
| Message après changement de statut | Messages à jour | L'ancien message « Convention créée au statut Brouillon… » reste affiché après les changements de statut (anomalie A8) | Partiel |

### 3.2 Responsable de suivi — `issouf`

| Fonctionnalité | Attendu | Constaté | Résultat |
|---|---|---|---|
| Connexion / menus | Engagements, Conventions, Partenaires | Conformes, arrivée sur Engagements | OK |
| Engagements | Ses seules conventions en cours | 9 conventions (dont la 31 confidentielle qu'il suit) | OK |
| Engagement sur une convention qu'il ne suit pas | Refusé | `POST /api/conventions/3/engagements` → 403 RG-09 | OK |
| Liste des conventions | Uniquement celles qu'il suit | 16 (15 + la convention de test) ; aucun bouton « Nouvelle convention » | OK |
| Export CSV | Selon le CDC | L'API l'autorise (200) mais le bouton n'est affiché qu'au gestionnaire (anomalie A7) | Partiel |
| Fiche convention | Lecture seule | Aucun bouton de modification, de statut ni de dépôt | OK |
| Nom du responsable de suivi sur la fiche | Nom affiché | « — » : `GET /api/utilisateurs?profil=RESPONSABLE_SUIVI` → 403 (anomalie A5) | KO |
| Convention d'un autre responsable (`/conventions/3`) | Inaccessible | « Convention introuvable » (API 404) | OK |
| `/conventions/nouvelle`, `/conventions/31/modifier`, `/echeances`, `/indicateurs`, `/administration` | Refusés | « Accès refusé » sur chacune | OK |
| Partenaires | Lecture seule, conventions filtrées | Pas de « Nouveau partenaire » ; fiche USN : 4 conventions visibles au lieu de 6 | OK |
| Déconnexion | | Retour connexion, session 401 | OK |

### 3.3 Responsable de suivi — `fatou`

| Fonctionnalité | Attendu | Constaté | Résultat |
|---|---|---|---|
| Connexion / Engagements | Ses conventions | 11 conventions en cours, 1 engagement en retard | OK |
| Liste des conventions | Les siennes | 16 (ses 15 + `ESSAI-VERIF-RG03` créée pour elle) | OK |
| Convention confidentielle qu'elle suit (`/conventions/3`) | Visible | Affichée | OK |
| Convention d'Issouf (`/conventions/31`) | Invisible | « Convention introuvable » | OK |
| Nom du responsable sur la fiche | Nom affiché | « — » (anomalie A5) | KO |

### 3.4 Juriste — `juriste`

| Fonctionnalité | Attendu | Constaté | Résultat |
|---|---|---|---|
| Connexion / menus | Conventions, Partenaires | Conformes, arrivée sur Conventions | OK |
| Liste | Toutes sauf confidentielles | 28 (API) ; aucune action de création / export | OK |
| Fiche non confidentielle | Lecture seule | Aucune action | OK |
| Fiche confidentielle (`/conventions/15`) | Inaccessible | « Convention introuvable » (404) | OK |
| Engagements | Interdits | « Accès refusé » | OK |
| Partenaires | Conventions confidentielles masquées | Fiche USN : 5 conventions (la 31, confidentielle, absente) | OK |
| Nom du responsable sur la fiche | Nom affiché | Même page que pour Issouf, et la route des responsables lui répond aussi 403 : « — » attendu (anomalie A5 ; non relu à l'écran pour ce compte) | KO |
| Export CSV | Selon le CDC | API 200, bouton absent (anomalie A7) | Partiel |

### 3.5 Direction — `mariam`

| Fonctionnalité | Attendu | Constaté | Résultat |
|---|---|---|---|
| Connexion / menus | Indicateurs seul | Conforme | OK |
| Tableau de bord | Indicateurs en lecture seule | Même contenu que pour le gestionnaire, aucun lien vers les fiches | OK |
| `/conventions` et API conventions / partenaires | Refusés | « Accès refusé » ; API 403 | OK |

### 3.6 Administrateur — `admin`

| Fonctionnalité | Attendu | Constaté | Résultat |
|---|---|---|---|
| Connexion / menus | Administration seul | Conforme | OK |
| Liste des comptes | Identifiant, nom, courriel, profil, état | 7 comptes, `ancien` « Désactivé » | OK |
| Créer un compte (US-02) | 201 | Compte `essai.verif` créé (profil Juriste) | OK |
| Courriel en double / invalide | Refusé | 409 COURRIEL_EXISTANT / 422 | OK |
| Modifier un compte | Nom, profil | Prénom et profil (→ Responsable de suivi) modifiés | OK |
| Désactiver / réactiver un compte | | Les deux fonctionnent | OK |
| Désactiver son propre compte | Refusé | Bouton désactivé dans l'interface ; API → 422 COMPTE_COURANT | OK |
| Délai d'alerte | Modifiable, borné | 45 puis 60 → 200 ; −3 → 422 « entre 1 et 365 jours » | OK |
| État des notifications courriel (US-17) | Affiché sans secret | « Envoi des rappels par courriel : non configuré » (`smtpConfigure: false`) : le `.env` de ce poste ne contient pas la configuration SMTP décrite dans `ETAT_DES_MODIFICATIONS_ET_LANCEMENT.md`. Envoi réel non testable | Partiel |
| Historique (US-19) | Événements récents, filtres | Toutes les actions du test apparaissent avec auteur et détails ; filtre par entité OK. Les filtres par date et par auteur annoncés dans le document d'état n'existent pas (seulement des colonnes) ; l'API n'accepte que `entite` et `limite` | Partiel |
| Accès aux conventions | Refusé (profil technique) | API 403, pas de menu | OK |

### 3.7 Compte désactivé — `ancien`

| Fonctionnalité | Attendu | Constaté | Résultat |
|---|---|---|---|
| Connexion | Refusée | 401, message générique « Identifiant ou mot de passe incorrect » | OK |

---

## 4. Anomalies

### A1 — RG-03 non appliquée par l'API : activation sans PDF signé (gravité haute) — **backend (Aaron)**
Étapes : en gestionnaire, `POST /api/conventions` sans PDF → id 32 ; `PATCH /api/conventions/32/statut`
`{"statut":"EN_VALIDATION"}` puis `{"statut":"ACTIVE"}` → 200 et 200, `versions: []`.
L'interface bloque (« Déposer d'abord le document signé »), mais un appel direct contourne la règle.
Fichier probable : `backend/conventions/services/service_cycle_vie.py` (`changer_statut` ne vérifie pas
l'existence d'une version de document avant `ACTIVE`). Déjà signalé au §4 de `MODIFICATIONS_DEPUIS_FUSION_BACKEND.md`.

### A2 — Un avenant réactive une convention résiliée (gravité haute) — **backend (Aaron)**
Étapes : convention 32 en ACTIVE ; `PATCH …/statut {"statut":"RESILIEE"}` → 200 ;
`POST /api/conventions/32/avenants` (nouvelle date + PDF) → 200, statut **ACTIVE**.
L'avenant écrit `convention.statut = "ACTIVE"` sans passer par `verifier_transition` (RG-04 : RÉSILIÉE et EXPIRÉE
sont des états finaux). À trancher : un avenant sur une convention expirée est peut-être voulu (US-15), sur une
résiliée sûrement pas. Fichier : `backend/conventions/controleurs/routes_conventions.py`, `enregistrer_avenant`.

### A3 — Impossible d'ouvrir ou de télécharger un PDF déposé (gravité moyenne) — **frontend (Jordy)**
Étapes : en gestionnaire, ouvrir `/conventions/31`, section Documents : le nom du fichier n'est ni un lien ni un
bouton. L'API `GET /api/conventions/31/documents/1` répond 200 (`application/pdf`, `attachment`).
La fonction `adresseVersion` de `frontend/src/api/client.ts` n'est utilisée par aucune page (seulement par le mock
de test) : le lien a probablement disparu lors de la refonte du design.
Fichier : `frontend/src/pages/fiche/ConsultationConvention.tsx` (tableau « Versions du PDF »).

### A4 — Session expirée non détectée pendant la navigation (gravité moyenne) — **frontend (Jordy)**
Étapes : connecté en `awa`, supprimer la session (`POST /api/auth/deconnexion` depuis la console, équivalent d'un
cookie expiré), cliquer sur le menu Conventions : les appels répondent 401, la page affiche « 0 conventions »
avec « Awa Ouattara » toujours dans l'en-tête. Le retour à la connexion n'a lieu qu'au rechargement.
La session n'est vérifiée qu'au démarrage (`frontend/src/session/FournisseurSession.tsx`) ; un 401 reçu par
`frontend/src/api/client.ts` ailleurs que sur la connexion devrait déconnecter l'utilisateur.

### A5 — Nom du responsable de suivi affiché « — » pour Responsable de suivi et Juriste (gravité basse) — **frontend + backend**
Étapes : se connecter en `issouf`, `fatou` ou `juriste`, ouvrir une fiche : « Responsable de suivi : — ».
L'onglet réseau montre `GET /api/utilisateurs?profil=RESPONSABLE_SUIVI` → 403 à chaque fiche (erreurs rouges
en console). Le JSON de la convention ne contient que `responsableSuiviId`.
Correction possible d'un côté ou de l'autre : ajouter le nom du responsable dans `convention_json`
(`backend/commun/serialisation.py`, Aaron), ou ne pas appeler cette route pour ces profils
(`frontend/src/pages/fiche/ConsultationConvention.tsx`, Jordy).

### A6 — Date de fin calculée à partir de la durée : un jour de plus que les données existantes (gravité basse, à confirmer) — **backend + frontend**
Étapes : créer une convention avec date d'effet 01/09/2026 et durée 48 mois → date de fin 01/09/2030.
Les conventions du jeu fictif finissent la veille (10/01/2022 + 60 mois → 09/01/2027), et `mois_entre`
(`backend/commun/dates.py`) suppose aussi une fin « la veille ». `ajouter_mois` (backend) et `ajouterMois`
(`frontend/src/outils/dates.ts`) ne retirent pas ce jour. À confirmer avec la formulation exacte de RG-02.

### A7 — Export CSV : bouton réservé au gestionnaire alors que l'API l'ouvre aussi au responsable et au juriste (écart, à trancher) — **frontend ou backend**
`frontend/src/pages/ListeConventions.tsx` n'affiche « Exporter (CSV) » que si `peutCreerConvention` ;
`GET /api/conventions/export` accepte GESTIONNAIRE, RESPONSABLE_SUIVI et JURISTE. Les deux doivent suivre le CDC (US-13).

### A8 — Message périmé sur la fiche après un changement de statut (cosmétique) — **frontend (Jordy)**
Après création puis « Soumettre à validation », le bandeau « Convention créée au statut Brouillon… » reste affiché
au-dessus de « Statut changé : En validation ». Fichier : `frontend/src/pages/fiche/ConsultationConvention.tsx`.

### Remarques sans anomalie
- Première extraction IA ≈ 140 s (chargement du modèle de 2,1 Go en plus des ≈ 80 s annoncés). L'API reste
  réactive pendant ce temps.
- Deux 401 en console à l'ouverture de la page de connexion : c'est la vérification `GET /api/auth/session`
  sans cookie, comportement attendu.
- Depuis Python sous Windows, `http://localhost:8000` coûte ≈ 2 s par requête (essai IPv6 avant IPv4) ;
  `127.0.0.1` répond immédiatement. Sans effet dans le navigateur.
- Pendant les tests, Vite a rechargé à chaud `client.ts` et d'autres fichiers : une autre session modifiait le
  frontend dans ce même dossier (`git status` : `index.css`, `Connexion.tsx` modifiés). Les constats valent pour
  l'état du code à ce moment-là.
- Non testé : comportement « IA indisponible » (il aurait fallu arrêter ou reconfigurer le backend), envoi réel
  des courriels (SMTP non configuré), passage automatique en « Expirée » / tacite reconduction (tâche quotidienne).

---

## 5. Données de test créées dans `conventrack_dev.db`

| Élément | Identifiant | Détail |
|---|---|---|
| Convention | id 31, `CONV-2026-101` | Créée par l'IA depuis `val_01_accord_universitaire.pdf`, partenaire Université Sahel-Nord, responsable Issouf ; passée Active ; objet suffixé « (essai verification) » ; **confidentielle** ; 3 versions PDF (v1 val_01, v2 `essai_v2_signee.pdf`, v3 avenant) ; date de fin portée au 31/08/2031 par avenant |
| Engagement | id 7 sur la convention 31 | « Essai vérif : accueillir 2 doctorants », réalisé |
| Activité | id 4 sur la convention 31 | « Essai vérif : séminaire », 3 bénéficiaires |
| Convention | id 32, `ESSAI-VERIF-RG03` | Sans PDF, responsable Fatou, partenaire 11 ; Brouillon → En validation → Active → Résiliée → Active (avenant, fin 01/01/2029, 1 version PDF) |
| Partenaire | id 11 | « Université Saaba-Nord (essai vérif) », Burkina Faso, Saaba |
| Compte | `essai.verif` | Créé Juriste, modifié en Responsable de suivi (prénom « Essai2 »), laissé **désactivé** |
| Paramètre | `delaiAlerteJours` | Passé à 45 puis remis à 60 |

Aucune donnée du jeu fictif d'origine n'a été modifiée, hormis les entrées d'historique qui accompagnent ces essais.
Ces éléments s'effacent en rechargeant une base neuve (`python -m backend.scripts.charger_donnees_fictives` sur une
base vide).

---

## 6. Résumé

Sur l'ensemble des 7 comptes, les droits sont bien appliqués des deux côtés : menus, pages « Accès refusé »,
réponses 403/404 de l'API et confidentialité (la convention confidentielle n'est visible que du gestionnaire et de
son responsable). Le parcours principal du gestionnaire fonctionne de bout en bout : import PDF avec l'IA locale
(tous les champs proposés), création, modification journalisée, circuit de statuts avec renvoi en brouillon,
versions PDF, partenaires avec détection des doublons, engagements, activités, indicateurs. L'administration
(comptes, délai, historique) fonctionne.
Deux défauts de règles métier relèvent du backend : l'API active une convention sans PDF (RG-03) et un avenant
réactive une convention résiliée. Côté frontend, les PDF déposés ne peuvent pas être ouverts, et une session expirée
n'est détectée qu'au rechargement. Restent des écarts mineurs : responsable affiché « — » pour trois profils,
date de fin décalée d'un jour, export CSV et filtres d'historique à aligner sur le CDC.
