"""Texte des 10 conventions fictives (aucune donnée réelle), source des PDF de pdf_fictifs/.

Formats volontairement variés (L2 partie 7) : dates en chiffres ou en lettres, durée en lettres,
partenaire cité en premier ou en second, objet sur la ligne du titre ou en dessous, pièges
(préavis, délai de mise en demeure). Les conventions 1 à 6 servent à mettre au point les règles ;
les conventions 7 à 10 sont gardées pour le contrôle final.
Caractères limités au Latin-1 : les polices de base des PDF générés n'en ont pas d'autres.
"""

CONVENTIONS: dict[str, str] = {
    "pdf_01.pdf": """CONVENTION DE PARTENARIAT
Référence : CONV-2026-011

Entre :
L'Institut International d'Ingénierie de l'Eau et de l'Environnement (2iE), établissement \
d'enseignement supérieur dont le siège est à Ouagadougou, Burkina Faso, représenté par son \
Directeur général, ci-après dénommé « 2iE », d'une part,
Et :
L'Université Alpha (fictif), établissement public situé à Abidjan, Côte d'Ivoire, représentée \
par son Président, ci-après dénommée « le Partenaire », d'autre part.

Il a été convenu ce qui suit.

Article 1 - Objet
La présente convention a pour objet d'organiser la mobilité des étudiants et des enseignants \
entre les deux établissements. Les modalités pratiques sont précisées en annexe.

Article 2 - Engagements des parties
2iE s'engage à accueillir chaque année deux étudiants en master. Le Partenaire s'engage à \
accueillir deux étudiants de 2iE dans les mêmes conditions.

Article 3 - Durée et entrée en vigueur
La présente convention est conclue pour une durée de trois (3) ans. Elle prend effet le \
1er avril 2026.

Article 4 - Résiliation
Chaque partie peut résilier la convention moyennant un préavis de trois (3) mois, notifié par \
lettre recommandée.

Fait à Ouagadougou, le 12 mars 2026, en deux exemplaires originaux.
""",
    "pdf_02.pdf": """CONVENTION DE STAGE
N° CONV-2025-021

ENTRE
Société Beta SA (fictif), société anonyme au capital de 10 000 000 FCFA, dont le siège est à \
Bobo-Dioulasso, ci-après « l'Entreprise », d'une part,
ET
l'Institut 2iE, Rue de la Science, Ouagadougou, d'autre part.

ARTICLE 1 : OBJET DE LA CONVENTION
Cette convention fixe les conditions d'accueil en stage des élèves ingénieurs de 2iE au sein \
de l'Entreprise.

ARTICLE 2 : DURÉE
La convention est conclue pour vingt-quatre (24) mois, à compter du 01/02/2025 et jusqu'au \
31/01/2027.

ARTICLE 3 : GRATIFICATION
L'Entreprise verse au stagiaire une gratification mensuelle fixée d'un commun accord.

Signée le 15/01/2025 à Ouagadougou.
""",
    "pdf_03.pdf": """ACCORD DE COOPÉRATION SCIENTIFIQUE

Entre l'Institut International d'Ingénierie de l'Eau et de l'Environnement, ci-après « 2iE », \
d'une part,
et l'association Eau Pour Tous (fictif), dont le siège est à Lyon, France, ci-après « EPT », \
d'autre part.

Article premier - Objet
Le présent accord a pour objet la conduite d'un programme de recherche commun sur \
l'assainissement autonome en milieu rural.

Article 2 - Durée
Le présent accord est conclu pour une période de cinq (5) années. Il entre en vigueur à la date \
de sa signature par les deux parties.

Article 3 - Fin de l'accord
Sauf renouvellement exprès, l'accord expire le 28 février 2030.

Ouagadougou, le 1er mars 2025
""",
    "pdf_04.pdf": """CONVENTION DE FORMATION CONTINUE
Référence : CONV-2024-044

Entre :
L'Agence Delta (fictif), administration publique sise à Niamey, Niger, représentée par son \
Directeur, d'une part,
Et :
L'Institut International d'Ingénierie de l'Eau et de l'Environnement (2iE), d'autre part.

Il est convenu ce qui suit :

Article 1. Objet
2iE assure la formation continue des agents de l'Agence Delta dans le domaine de la gestion \
des ressources en eau.

Article 2. Durée
La convention est valable du 1er mai 2024 jusqu'au 30 avril 2029, soit une durée de cinq ans.

Article 3. Financement
Les frais de formation sont à la charge de l'Agence Delta, selon le devis annexé.

Signé à Ouagadougou le 22 avril 2024.
""",
    "pdf_05.pdf": """CONVENTION-CADRE DE COOPÉRATION ACADÉMIQUE

Entre
l'École Zeta (fictif), Bamako, Mali, ci-après « l'École », d'une part,
et
2iE, Ouagadougou, Burkina Faso, d'autre part.

TITRE I - OBJET
La présente convention-cadre définit le cadre général de la coopération académique entre \
l'École et 2iE.

TITRE II - DURÉE
La présente convention-cadre est conclue pour deux ans à compter du 1er septembre 2026. Elle \
pourra être renouvelée par avenant.

Fait en deux exemplaires à Ouagadougou, le 20 juillet 2026.
""",
    "pdf_06.pdf": """CONVENTION DE RECHERCHE
CONV-2023-007

Entre l'Institut 2iE, d'une part, et l'Institut Gamma (fictif), établissement de recherche \
à Cotonou, Bénin, d'autre part, il a été convenu ce qui suit.

Article 1 - Objet
L'objet de la présente convention est la réalisation conjointe d'études hydrologiques dans le \
bassin de l'Ouémé.

Article 4 - Durée
La convention est conclue pour une durée de quarante-huit (48) mois. Elle prend effet le \
01.07.2023 et expire le 30.06.2027. Elle est renouvelable par tacite reconduction.

Article 5 - Résiliation
En cas de manquement, la convention peut être résiliée après une mise en demeure restée sans \
effet pendant un (1) mois.

Fait à Cotonou, le 15.06.2023.
""",
    "pdf_07.pdf": """CONVENTION DE MOBILITÉ INTERNATIONALE
Réf. CONV-2026-014

Les soussignés :
L'Université Epsilon (fictif), Lomé, Togo, représentée par son Recteur, d'une part,
Et l'Institut International d'Ingénierie de l'Eau et de l'Environnement (2iE), d'autre part,
conviennent de ce qui suit.

Article 1er : Objet
La convention organise les échanges d'étudiants de licence et de master entre l'Université \
Epsilon et 2iE.

Article 6 : Durée de validité
La présente convention prend effet le 15 janvier 2026 pour une durée de deux (2) ans.

Fait à Lomé, le 10 janvier 2026.
""",
    "pdf_08.pdf": """PROTOCOLE D'ACCORD

Entre :
- l'Institut Polytechnique Atlantique (fictif), IPA, Dakar, Sénégal, d'une part ;
- 2iE, Ouagadougou, Burkina Faso, d'autre part.

Objet : Le présent protocole a pour objet la mise en place d'un double diplôme d'ingénieur en \
génie civil.

Durée : dix-huit (18) mois à compter du 1er octobre 2025. Le protocole prendra fin le \
31 mars 2027.

Date de signature : 18/09/2025
""",
    "pdf_09.pdf": """CONVENTION D'ACCUEIL DE STAGIAIRES

Entre Faso Énergie SA (fictif), Ouagadougou, ci-après « l'entreprise d'accueil », d'une part, \
et 2iE, d'autre part.

ARTICLE 1 - OBJET
L'entreprise d'accueil reçoit chaque année des élèves ingénieurs de 2iE pour des stages de fin \
d'études.

ARTICLE 2 - DURÉE
La convention est conclue pour une durée d'un (1) an renouvelable. Date d'effet : 1er juin 2026.

Ouagadougou, le 28 mai 2026
""",
    "pdf_10.pdf": """CONVENTION DE COOPÉRATION
Référence : CONV-2026-017

Entre :
L'Université Sahel-Nord (fictif) (USN), Ouahigouya, Burkina Faso, d'une part,
Et :
2iE, d'autre part.

Article 1 - Objet
Les parties s'associent pour développer des formations courtes en énergies renouvelables.

Article 2 - Entrée en vigueur et durée
La convention entrera en vigueur le 01/02/2026 et restera valable jusqu'au 31/01/2027, soit \
douze (12) mois.

Article 3 - Résiliation
Un préavis de deux (2) mois est requis.

Fait à Ouagadougou le 26/01/2026
""",
}

# PDF de mise au point des règles, et PDF gardés pour le contrôle de généralisation.
MISE_AU_POINT = [f"pdf_{i:02d}.pdf" for i in range(1, 7)]
CONTROLE = [f"pdf_{i:02d}.pdf" for i in range(7, 11)]
