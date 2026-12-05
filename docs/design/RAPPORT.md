# ConvenTrack — refonte UI/UX : trois directions et recommandation

*Dossier `docs/design/` · 5 décembre 2026 · maquettes statiques, données fictives.*

Ouvrir `docs/design/index.html` dans un navigateur : la page renvoie aux trois maquettes
(`A-registre/`, `B-atelier/`, `C-carnet/`). Chaque maquette est un fichier HTML autonome et
cliquable, avec quatre écrans : **Échéances**, **Nouvelle convention**, **Engagements sur
téléphone (360 px)** et **Fiche de style** (palette, typographie, espacement, statuts, bandeaux,
boutons). Le script commun est dans `commun/maquette.js` ; une copie est intégrée à chaque page
pour qu'elle s'ouvre partout, y compris par double-clic.

---

## 1. Ce qui ne va pas dans l'interface actuelle

Constat tiré de `frontend/src/index.css` et des pages (lecture seule) :

| Zone | Constat | Effet |
|---|---|---|
| Statuts | Pastilles pastel pleines (`.badge-*`, `.statut-en_retard` rouge, `.statut-a_realiser` bleu, `.message-retard` rouge) | Bruit visuel. Le sens ne passe que par la couleur, ce que proscrit le critère 1.4.1 des WCAG et du RGAA. La contrainte de l'utilisateur va dans le même sens. |
| IA | Champs proposés sur fond jaune avec bordure jaune | Criard. Se confond avec un avertissement. |
| Tableaux | Bordures sur toutes les cellules, en-tête gris, police système 14 px | Effet « tableur ». Lignes peu lisibles. Numéros et dates alignés à gauche. |
| Navigation | Bandeau bleu-gris et menu gris clair de 180 px | Daté. La page active se distingue mal. |
| Typographie | `system-ui`, h1 à 1,4 rem, aucune échelle | Hiérarchie plate : titres, chapôs et métadonnées se ressemblent. |
| Formulaire | Libellés à gauche sur 150 px, astérisques, colonnes `auto-fit` | Lecture en zigzag. Le regroupement des champs n'apparaît pas. Pas de résumé des erreurs. |
| Onglets | Façon intercalaires de navigateur | Lourds. Incohérents avec le reste. |
| Mobile | Tuiles empilées, pastilles colorées, gros boutons secondaires | Correct sur le fond mais sans hiérarchie : tout a le même poids. |

## 2. Principes communs aux trois directions

Ils s'appliquent quelle que soit la direction retenue.

1. **Le statut ne se colorie pas.** Selon Carbon, un indicateur d'état doit combiner au moins deux
   moyens parmi couleur, forme et symbole. On garde **forme + mot**, dans la couleur du texte. Selon
   le cas, on y ajoute la **graisse** (gras = une action est attendue), la **position** (groupe, tri,
   colonne dédiée) ou la **formulation** (« dans 35 jours »). Tout reste lisible en niveaux de gris
   et à l'impression.
2. **Ne pas répéter le statut quand le contexte le dit déjà.** Dans l'onglet « À renouveler », la
   ligne n'a pas besoin d'un badge « À renouveler ». L'information utile est le **nombre de jours**.
3. **Une seule couleur d'action** pour les liens, le bouton principal, le focus et la sélection.
   Le rouge sert **uniquement aux erreurs de saisie**, toujours doublé d'un texte et d'une barre :
   c'est l'usage attendu, qui ne relève pas de la contrainte sur les statuts.
4. **Contrastes vérifiés.** Texte ≥ 4,5:1, bordures de champs et éléments graphiques ≥ 3:1
   (WCAG 1.4.11). Toutes les valeurs sont calculées dans les fiches de style.
5. **Formulaires.** Libellé au-dessus du champ. On signale les champs **facultatifs** plutôt que de
   mettre des astérisques, à la manière de GOV.UK. Les champs sont groupés par sections avec
   légende. En cas d'erreur, un **résumé** en tête de formulaire reçoit le focus et liste des liens
   vers chaque champ fautif, eux-mêmes signalés. La date de fin calculée s'affiche en champ en
   lecture seule.
6. **Préremplissage IA sobre.** Le champ proposé a une **bordure en tirets** (« provisoire ») et une
   mention textuelle avec l'**extrait du PDF**. Toute saisie retire la marque. Les classes
   `propose-ia` et `ligne-champ` ainsi que le comportement testé sont conservés.
7. **Sélecteur multi-partenaires** en *combobox* ARIA 1.2 avec jetons. Le clavier fonctionne :
   ↑ ↓ Entrée, Retour arrière pour retirer le dernier jeton, Échap. Chaque ajout ou retrait est
   annoncé, et la liste vide propose « Créer le partenaire ».
8. **Tableaux.** Filets horizontaux seulement, chiffres tabulaires, quantités alignées à droite,
   tri par défaut affiché en légende, lignes de 44 px ou plus.
9. **Mobile (ENF-05).** Cibles de 44 à 48 px (WCAG 2.5.8 exige 24 px ; 44 px est la recommandation
   Apple et Material). Action principale à portée de pouce. Retards placés en tête. Confirmations
   annoncées par une zone `aria-live`.
10. **États vides et messages** rédigés : ce qui est vrai, puis ce que l'on peut faire.

## 3. Les trois directions

| | **A · Registre** | **B · Atelier** | **C · Carnet** |
|---|---|---|---|
| Idée | Registre administratif clair, typographique (DSFR, GOV.UK, USWDS) | Outil de travail dense et calme (Linear, Stripe, Atlassian) | Carnet éditorial rédigé en phrases (Notion, presse, agenda Airtable) |
| Palette | Blanc, encre `#1b1f24`, gris `#4d5662`, **bleu d'action `#1f4e8c`** | Gris chauds `#f7f7f5` / `#efefec`, encre `#1d1d1b`, **ardoise `#34446e`** | Papier `#fbfaf6`, crème `#f3f0e8`, encre `#20242b`, **bleu nuit `#22385a`** |
| Typographie | Public Sans (OFL, USWDS) 16 px ; titres 36/20 | Inter 14 px ; titres 24/16 ; graisses 400/500/600 | Source Serif 4 pour les titres et chapôs, Source Sans 3 pour l'interface (17 px) |
| Espacement | Base 4 : 4-8-12-16-24-32-48-64 | Base 4, dense : 4-8-12-16-20-24-32-48 | Base 4, aéré : 4-8-12-16-24-32-48-72 |
| Navigation | Barre horizontale sous l'en-tête, filet de 3 px sous la page active | Barre latérale atténuée, compteurs, recherche Ctrl K, vues enregistrées | Sommaire textuel avec sous-ligne (« 5 à renouveler »), sans icônes |
| Échéances | Chiffres clés en texte, tableau groupé par mois, colonne « Reste » en gras, panneau de renouvellement sous le tableau | Frise des 60 jours, tableau dense avec **jauge de temps** monochrome, **tiroir** latéral | **Agenda** : grand numéro du jour, phrase « Se termine dans 35 jours », renouvellement déplié sur place |
| Formulaire | Sections numérotées et colonne latérale fixe (PDF, préremplir, avancement par section) | Cartes « titre et explication à gauche, champs à droite », interrupteurs, barre d'actions fixe avec jauge | **PDF et formulaire côte à côte** : les passages lus par l'IA sont soulignés et numérotés ①–⑤, chaque champ renvoie à son numéro |
| Statut | Icône de forme + mot ; gras si une action est attendue, gris si clos | Position (groupes « En retard / À venir / Réalisés ») + jauge + mot | Phrase complète ; le libellé officiel reste dans les filtres |
| Mobile | Liste, retard écrit en gras avec filet noir, bouton fixe en bas | Groupes, rond à cocher de 44 px, barre d'onglets en bas | Phrase d'accueil, cartes rédigées, grand cercle de 48 px à cocher |

### Évaluation (de 1 à 5)

| Critère | A | B | C |
|---|:-:|:-:|:-:|
| Respect de la contrainte « statuts sans couleur » | 5 | 5 | 5 |
| Lisibilité, accessibilité (RGAA / WCAG AA) | **5** | 4 | 5 |
| Efficacité pour l'usage quotidien d'Awa (listes longues) | 4 | **5** | 3 |
| Lisibilité pour la Direction et sur mobile | 4 | 3 | **5** |
| Cohérence avec un établissement public (2iE) | **5** | 3 | 4 |
| Effort pour l'appliquer à `index.css` et aux pages existantes | **5** (faible) | 2 (fort : tiroir, frise, raccourcis) | 3 (moyen : vue PDF) |
| Compatibilité avec les tests existants | **5** | 4 | 3 (« En retard » devient une phrase) |

## 4. Recommandation

**Retenir A « Registre » comme base**, en y greffant deux idées des autres directions :

- **de C**, la **vue PDF à côté du formulaire avec renvois numérotés** vers les extraits lus par
  l'IA. C'est la meilleure réponse au critère « l'IA propose, l'humain valide » (RG-11). Elle peut
  venir dans un second temps, la colonne latérale de A suffisant au départ ;
- **de B**, la **jauge de temps monochrome** dans la colonne « Reste », et le **regroupement des
  engagements** par « En retard / À venir / Réalisés » sur mobile.

Raisons : A est la plus sobre et la plus accessible. Elle correspond le mieux à une application
institutionnelle d'école, se transpose presque champ pour champ dans le CSS maison actuel (les
classes existantes peuvent rester) et ne casse pas les tests.

### Variante A2 (demandée après la première revue)

**Retenue par l'utilisateur le 5 décembre 2026 comme base de la refonte.**

`A2-registre-lateral/` reprend A dans la disposition de C. Le menu passe dans une **barre latérale
bleu moyen `#2f64a3`** : le blanc dessus est à 6,0:1, l'entrée active est en `#24538c` et les
sous-lignes en `#e3ecf7`. Un premier essai en `#14263f`, trop foncé, a été écarté. Chaque entrée a
une sous-ligne de contexte, l'entrée active est marquée d'un filet blanc et le compte est en bas.
Une **barre de bas de même couleur** encadre la page ; la barre latérale, collante, s'arrête
au-dessus d'elle. Sous 1000 px, la barre latérale devient une barre horizontale en haut. Le bleu
d'action `#1f4e8c` reste réservé aux liens et aux boutons du contenu.

### Ordre d'application proposé (pour la session de refonte)

1. Jetons de conception en variables CSS dans `index.css` : couleurs, typographie, espacements.
   Ajouter la règle `[hidden]{display:none!important}` et un focus visible global.
2. Gabarit : en-tête avec filet noir, navigation horizontale, `aria-current` sur la page active.
3. Composant `Statut` à la place de `BadgeStatut` : icône SVG en `currentColor` + libellé, avec une
   variante forte et une variante atténuée. Supprimer les classes `.badge-*`, `.statut-*` et
   `.message-retard` colorées.
4. Tableaux : filets horizontaux, `.num` alignées à droite, légende de tri, ligne de groupe.
5. Formulaire de convention : sections avec `fieldset`/`legend`, libellés au-dessus, mention
   « (facultatif) », résumé d'erreurs focalisable, marque IA en tirets avec extrait, combobox
   partenaires.
6. Mobile Engagements : retards en tête, texte « En retard de N jours », bouton fixe en bas.
7. Bandeaux (`.bandeau`), états vides, puis les autres pages (Partenaires, Indicateurs,
   Administration, Connexion).

### Points d'attention

- **Polices.** Les maquettes chargent Google Fonts. Pour l'application, il faut les **héberger
  localement**, par exemple avec le paquet npm `@fontsource/public-sans`. Cela demande une
  installation, donc l'**accord de l'utilisateur**. Sinon, la pile système (`system-ui`) reste
  acceptable. La police **Marianne est réservée aux sites de l'État français** : ne pas l'utiliser.
- **Tests existants.** Ils s'appuient sur le texte exact `En retard` (`Engagements.test.tsx`), le
  sélecteur `.pastille` (`FicheConvention.test.tsx`), `.ligne-champ` et `propose-ia`. On garde ces
  noms ou on adapte les tests en même temps. Pour C, écrire le libellé `En retard` dans un élément
  à part, suivi de « de 20 jours ».
- **Ce qui n'a pas été fait.** Aucune modification hors de `docs/design/`, aucun commit, aucune
  installation. Les maquettes ont été vérifiées dans le panneau navigateur de l'application, sans
  accès réseau, donc avec les polices de repli. Elles n'ont pas été testées avec un lecteur
  d'écran réel.

## 5. Sources consultées

- Carbon Design System (IBM), *Status indicators* : règle « au moins deux parmi couleur, forme,
  symbole », contraste 3:1 —
  https://www.carbondesignsystem.com/building-blocks/core/patterns/status-indicators
- Cloudscape (AWS), *Status indicator* : « ne jamais se fier à la seule couleur » —
  https://cloudscape.design/components/status-indicator/
- GOV.UK Design System, *Tag* (la couleur ne doit pas être le seul porteur d'information),
  *Error summary*, *Question pages*, *Task list* —
  https://design-system.service.gov.uk/components/tag/ ·
  https://design-system.service.gov.uk/components/error-summary/ ·
  https://design-system.service.gov.uk/patterns/question-pages/ ·
  https://design-system.service.gov.uk/components/task-list/
- GOV.UK Service Manual, *Structuring forms* — https://www.gov.uk/service-manual/design/form-structure
- Système de Design de l'État (DSFR), typographie et principes (Marianne réservée aux sites .gouv.fr) —
  https://www.systeme-de-design.gouv.fr/version-courante/fr/fondamentaux/typographie
- Linear, *A calmer interface for a product in motion* (barre latérale atténuée, moins d'icônes et
  de couleurs) — https://linear.app/now/behind-the-latest-design-refresh
- Pencil & Paper, *Enterprise data tables* (alignement des nombres, densité) —
  https://www.pencilandpaper.io/articles/ux-pattern-analysis-enterprise-data-tables
- Tabulator, *Data table UI design: 15 best practices* (hauteurs de ligne Carbon : 24 à 64 px) —
  https://www.tabulator.info/blog/data-table-ui-design/
- W3C WAI-ARIA APG, *Combobox* et *Listbox* (multi-sélection) —
  https://www.w3.org/WAI/ARIA/apg/patterns/combobox/ · https://www.w3.org/WAI/ARIA/apg/patterns/listbox/
- W3C, *Understanding SC 2.5.8 Target Size (Minimum)* et *SC 1.4.11 Non-text Contrast* —
  https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html ·
  https://www.w3.org/WAI/WCAG21/Understanding/non-text-contrast.html
- USWDS (Public Sans), Section 508 *Making color usage accessible* —
  https://www.section508.gov/create/making-color-usage-accessible/
