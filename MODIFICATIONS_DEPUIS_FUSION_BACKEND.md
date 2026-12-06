# Modifications faites depuis la fusion du backend

Branche `Jordy-Poda`, du 06/12/2026. Ce document répond à `ETAT_DES_MODIFICATIONS_ET_LANCEMENT.md`
(Aaron) : il dit ce qui a changé après la fusion de `feature/conventrack-backend-integration`,
dans quels fichiers, et pourquoi.

| Commit | Contenu |
|---|---|
| `702abe0` | Fusion de la branche backend dans `Jordy-Poda` |
| `a4532ff` | Fusion du nouveau design (`claude/design-valide`) |
| `18a2854` | Frontend aligné sur le backend (session, confidentialité, historique, IA indisponible) |
| `27d5124` | IA : modèle de langage local avec les règles en secours, champs du formulaire complétés |
| `8908a0b` | IA : corpus de validation de 15 conventions fictives et mesure de fiabilité |
| `ba6bc4b` | Connexion : logo du 2iE en version claire, posé sur le fond sans tuile |
| `ac2181b` | Frontend : corrections A3, A4, A7 et A8 du rapport de vérification |

---

## 1. Fichiers du backend modifiés

Le backend d'Aaron a été repris tel quel à la fusion. Seuls cinq fichiers ont été retouchés
ensuite, tous dans le commit `27d5124`, pour brancher le modèle d'IA local.

| Fichier | Changement | Justification |
|---|---|---|
| `backend/conventions/controleurs/routes_conventions.py` | La route d'extraction appelle `service_extraction.extraire` via `run_in_threadpool` | L'extraction est un calcul bloquant (environ 80 s avec le modèle). Appelée directement dans une route `async`, elle gelait tout le serveur : plus aucune autre requête n'était servie pendant l'analyse. |
| `backend/config/parametres.py` | Nouveau réglage `chemin_modele_ia` (`CHEMIN_MODELE_IA`), vide par défaut | Le modèle (2,1 Go) reste hors du dépôt. Chaque poste indique son chemin dans son `.env`. |
| `backend/conventions/services/service_extraction.py` | `ExtracteurLlm(CHEMIN_MODELE_IA)` si le chemin est rempli, sinon `ExtracteurRegex()` | Sans modèle installé, le backend marche comme avant, avec les règles seules. |
| `backend/conftest.py` | `os.environ["CHEMIN_MODELE_IA"] = ""` avant les imports de l'application | Sinon les tests lisaient le `.env` et chargeaient le vrai modèle (un test passait de moins d'1 s à 135 s). Les tests restent rapides et identiques sur tous les postes. |
| `.env.example` | Ligne `CHEMIN_MODELE_IA=` documentée | Pour que chacun sache quoi remplir. Le vrai `.env` n'est pas versionné. |

**Effet sur l'API.** La réponse de `POST` extraction contient quatre champs de plus :
`intitule`, `typeConvention`, `taciteReconduction` (booléen) et `responsableSuivi`, au même
format `{valeur, extrait}` que les autres. Aucun champ n'est retiré ni renommé : le code
existant n'est pas cassé.

---

## 2. Module IA (`ia/`)

| Fichier | Changement | Justification |
|---|---|---|
| `ia/extracteurs/extracteur_llm.py` (nouveau) | Extracteur par modèle local Qwen2.5-3B-Instruct (GGUF, CPU), sortie JSON contrainte par un schéma, règles en secours | Les règles seules remplissaient la moitié des champs (51 %). Avec le modèle, 87 %. |
| idem | Garde-fous : l'extrait doit figurer mot pour mot dans le texte, dates au format ISO, durée entre 1 et 600 mois, type pris dans la liste du formulaire, référence, partenaire et responsable présents dans le texte | Le modèle peut inventer. Toute proposition non vérifiable est écartée et remplacée par celle des règles. |
| idem | Avertissement « Deux lectures possibles » quand le modèle et les règles divergent | La personne qui saisit voit le doute au lieu d'un choix silencieux. |
| idem | Si le modèle plante ou ne répond pas : avertissement et retour aux seules règles | L'extraction ne tombe jamais en erreur à cause du modèle. |
| `ia/metadonnees_proposees.py` | Ajout de `intitule`, `type_convention`, `tacite_reconduction`, `responsable_suivi` | Ces champs du formulaire n'étaient jamais proposés par l'IA. |
| `ia/requirements.txt` | `llama-cpp-python` documenté, avec la commande d'installation de la roue CPU précompilée | Pas de compilation nécessaire sur Windows, pas de GPU requis. |
| `ia/tests/test_extracteur_llm.py` (nouveau) | 12 tests avec un faux modèle | Teste les garde-fous et le secours sans charger le vrai modèle. |
| `ia/tests/test_extracteur_regex.py` | La liste des clés attendues inclut les 4 nouveaux champs | Suit l'ajout des champs. |
| `ia/donnees/validation/` (nouveau) | 15 conventions fictives écrites sans regarder les règles, avec les valeurs attendues, et `generer_pdf.py` pour produire les PDF | Mesurer la fiabilité sur des documents variés (dates en lettres, synonymes, deux signatures…). Les PDF ne sont pas versionnés (`*.pdf` dans `.gitignore`) : `python -m ia.donnees.validation.generer_pdf` les recrée. |
| `ia/evaluation_validation.py` (nouveau) | Compare règles seules et modèle + règles, champ par champ, et écrit `RESULTATS.md` | Résultat de référence : 51 % (règles seules) contre 87 % (modèle + règles), environ 80 s par PDF. |

**Essai écarté.** Un schéma plus strict, un exemple montré au modèle et une consigne plus
courte ont été essayés le 06/12 : 82 % seulement, avec 21 champs remplis à tort au lieu de 5.
Cette version n'a pas été gardée.

---

## 3. Frontend

| Fichier | Changement | Justification |
|---|---|---|
| `frontend/src/api/client.ts`, `api/types.ts`, `pages/Administration.tsx` | Versions d'Aaron reprises à la fusion | Ce sont celles qui parlent à son backend. |
| `frontend/src/donnees/fictives.ts` | Supprimé | Les données fictives viennent désormais de `backend/scripts/donnees_fictives.json`, chargé par les tests via `tests/fixtures/fictives.ts`. |
| `frontend/src/api/client.ts` | Ajout de `changerStatut` (appel `PATCH /api/conventions/{id}/statut`) | Le circuit de validation (US-07) passe par la route d'Aaron. |
| `frontend/src/outils/circuit.ts` | Transition « En validation → Brouillon » (« Renvoyer en brouillon ») | Le backend autorise ce retour ; l'interface ne le proposait pas. |
| `frontend/src/pages/fiche/ConsultationConvention.tsx` | Lien « Modifier la fiche », message après modification, bouton « Renvoyer en brouillon » | Rendre accessibles les routes de modification et de statut. |
| `frontend/src/pages/fiche/FormulaireConvention.tsx` | Mode édition (titres et boutons selon qu'il y a un `id`) ; remplissage des 4 nouveaux champs proposés par l'IA, avec la marque « proposé par l'IA » ; responsable cherché dans la liste, sinon avertissement « Responsable de suivi proposé non trouvé » | Le formulaire sert à la création et à la modification, et l'IA le remplit en entier. |
| `frontend/src/session/FournisseurSession.tsx`, `App.tsx`, `api/client.ts` (`lireSession`) | Session vérifiée au démarrage par `GET /api/auth/session` | Un cookie de session expiré ne laisse plus croire qu'on est connecté. |
| `frontend/src/api/client.ts` (`modifierConfidentialite`), `pages/fiche/ConsultationConvention.tsx` | Bouton de confidentialité, appel `PATCH /api/conventions/{id}/confidentialite` | La route existait côté backend sans écran pour l'utiliser. |
| `frontend/src/api/client.ts` (extraction) | Erreur 503 `IA_INDISPONIBLE` traitée à part, message « Le composant PDF local est indisponible. » | Message clair quand l'IA ne répond pas ; la saisie manuelle reste possible. |
| `frontend/src/pages/Administration.tsx` | Styles du design, historique d'une convention | Alignement sur le design validé et sur la route d'historique du backend. |
| `frontend/src/api/catalogues.ts` | Listes `TYPES_CONVENTION` et `TYPES_ORGANISATION` | Les mêmes valeurs que le backend, partagées par le formulaire et l'IA. |
| `frontend/src/index.css` | Classes `.ecran-saisie.sans-document` et `.formulaire-administration` | Mise en page du formulaire sans PDF et de l'écran d'administration. |
| `frontend/src/tests/…` | `Administration.test.tsx` réécrit pour l'interface d'Aaron ; message attendu « L'enregistrement est refusé » au lieu de « La création est refusée » ; nouveaux tests du circuit, de la session et des champs IA | Les tests suivent le code réel. |

| `frontend/src/assets/logo-2ie-clair.png`, `pages/Connexion.tsx`, `index.css` | Logo du 2iE en version claire, posé directement sur le fond de la page de connexion | Lisibilité du logo sur le fond sombre, sans tuile blanche. |

---

## 4. Vérification de toutes les fonctionnalités (06/12/2026)

L'application a été testée en marche (backend + frontend), compte par compte : gestionnaire,
deux responsables de suivi, juriste, direction, administrateur et compte désactivé. Le détail,
avec la matrice des codes HTTP par rôle, est dans `RAPPORT_VERIFICATION_FONCTIONNALITES.md`.
Les droits par rôle et le parcours principal fonctionnent. Huit anomalies ont été relevées.

### Corrigées dans le frontend (commit `ac2181b`)

| Anomalie | Fichiers | Changement | Justification |
|---|---|---|---|
| **A3** Impossible d'ouvrir un PDF déposé | `pages/fiche/ConsultationConvention.tsx`, `index.css` | Le nom de chaque version est un lien de téléchargement vers `GET /api/conventions/{id}/documents/{n}` | La route existait, aucun écran ne l'utilisait depuis la refonte du design. |
| **A4** Session expirée non détectée en cours de navigation | `api/client.ts`, `session/FournisseurSession.tsx`, `session/contexte.ts`, `pages/Connexion.tsx` | Tous les appels passent par une fonction commune : un 401 (hors connexion et vérification de session) déconnecte et renvoie à la connexion avec « Votre session a expiré. Reconnectez-vous pour continuer. » | Avant, l'écran restait affiché avec « 0 conventions » et le nom de l'utilisateur, jusqu'au rechargement. |
| **A7** Export CSV réservé au gestionnaire | `session/droits.ts`, `pages/ListeConventions.tsx` | Bouton « Exporter (CSV) » affiché aussi au responsable de suivi et au juriste | `GET /api/conventions/export` accepte déjà ces trois profils ; l'interface suit l'API. |
| **A8** Message périmé sur la fiche | `pages/fiche/ConsultationConvention.tsx` | Le bandeau « Convention créée… » ou « Modifications enregistrées » disparaît dès la première action sur la fiche | Il restait affiché au-dessus du message de l'action suivante (ex. « Statut changé »). |

Trois tests ajoutés (`Connexion.test.tsx`, `FicheConvention.test.tsx`) et un mis à jour
(`ListeConventions.test.tsx`). 86 tests, tsc, ESLint, Prettier et build OK.

### Décision prise : A6, date de fin calculée

On garde le calcul actuel, celui du critère d'acceptation d'US-04 :
**15/01/2027 + 36 mois = 15/01/2030** (même jour du mois). Rien n'est modifié, ni dans le
frontend ni dans `backend/commun/dates.py`. En revanche, les conventions de
`backend/scripts/donnees_fictives.json` finissent la veille (ex. 10/01/2022 + 60 mois →
09/01/2027) : c'est ce fichier qui s'écarte de la règle. À aligner si tu le souhaites.

---

## 5. Points restant à traiter côté backend (Aaron)

1. **A1, RG-03 (gravité haute)** : l'API active une convention sans aucun PDF déposé
   (`PATCH /api/conventions/{id}/statut {"statut":"ACTIVE"}` → 200). Seul le frontend bloque.
   Fichier probable : `backend/conventions/services/service_cycle_vie.py`, `changer_statut`.
2. **A2, avenant sur une convention résiliée (gravité haute)** : `POST /api/conventions/{id}/avenants`
   repasse une convention RÉSILIÉE en ACTIVE sans `verifier_transition` (RG-04 : RÉSILIÉE est un
   état final). Fichier : `backend/conventions/controleurs/routes_conventions.py`,
   `enregistrer_avenant`. À trancher pour une convention EXPIRÉE (US-15).
3. **A5, nom du responsable de suivi « — »** pour les profils Responsable de suivi et Juriste :
   la fiche appelle `GET /api/utilisateurs?profil=RESPONSABLE_SUIVI`, que
   `backend/comptes/controleurs/routes_comptes.py` (ligne 71) réserve au gestionnaire et à
   l'administrateur → 403. Correction proposée : ajouter le nom du responsable dans la réponse
   de la convention (`backend/commun/serialisation.py`).
4. **A6** : aligner les dates de fin de `donnees_fictives.json` sur US-04 (voir ci-dessus).
5. Les routes de démonstration `/items` et `/users` sont encore présentes.
6. Pas de route pour changer son mot de passe.
7. 16 fichiers du frontend ne passent pas `npx prettier --check src` (par exemple
   `pages/TableauDeBordDirection.tsx`, `tests/Administration.test.tsx`).
8. `ia/tests/test_lecteur_pdf.py::test_pdf_scanne_texte_non_lisible` échoue sur un poste sans
   Tesseract : le marquer « ignoré si Tesseract absent ».

---

## 6. Lancer avec le modèle d'IA

1. Télécharger `qwen2.5-3b-instruct-q4_k_m.gguf` (2,1 Go) hors du dépôt.
2. Installer `llama-cpp-python` dans `backend\.venv` (commande dans `ia/requirements.txt`).
3. Dans le `.env` à la racine : `CHEMIN_MODELE_IA=<chemin complet du .gguf>`.
4. Lancer uvicorn depuis la racine du dépôt (le `.env` est lu depuis le dossier courant).

Sans ces étapes, tout marche avec les règles seules.
