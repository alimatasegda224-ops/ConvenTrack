"""Corpus de validation : 15 conventions fictives, rédigées dans des styles variés.

Ces textes n'ont servi à mettre au point ni les règles ni la consigne du modèle : ils mesurent la
fiabilité sur des documents « jamais vus ». Tous les noms de personnes et d'organismes sont
inventés. Chaque convention donne son texte (balises : T titre, C centré, H rubrique,
P paragraphe, S tableau de signatures) et les valeurs attendues des champs du formulaire.

Règles du corrigé : date de fin absente du texte = date d'effet + durée (RG-02) ; tacite
reconduction None si le texte n'en dit rien ; partenaire sans article ni sigle.
"""

CONVENTIONS: list[dict] = [
    {
        "fichier": "val_01_accord_universitaire.pdf",
        "texte": [
            ("C", "Convention n° CONV-2026-101"),
            ("T", "CONVENTION-CADRE DE COOPÉRATION ACADÉMIQUE"),
            (
                "P",
                "Entre l'Institut International d'Ingénierie de l'Eau et de l'Environnement "
                "(2iE), sis à Ouagadougou, représenté par son Directeur général, d'une part,",
            ),
            (
                "P",
                "et l'Université Saaba-Nord (USN), sise à Saaba, représentée par son Président, "
                "le Pr Yacouba Nikièma (fictif), d'autre part,",
            ),
            ("H", "Article 1 - Objet"),
            (
                "P",
                "La présente convention a pour objet de développer des cours conjoints de "
                "licence en génie civil et d'harmoniser les programmes des deux établissements.",
            ),
            ("H", "Article 2 - Durée"),
            (
                "P",
                "La convention entre en vigueur le 1er septembre 2026 pour une durée de "
                "quatre (4) ans. Elle est renouvelable par tacite reconduction.",
            ),
            ("H", "Article 3 - Suivi"),
            ("P", "Pour le 2iE, le suivi est assuré par M. Issouf Sawadogo (fictif)."),
            ("P", "Fait à Ouagadougou, le 20 juillet 2026, en deux exemplaires."),
            ("S", ["Pour le 2iE", "Pour l'USN"]),
        ],
        "attendu": {
            "reference": "CONV-2026-101",
            "intitule": "Convention-cadre de coopération académique",
            "objet": "développer des cours conjoints de licence en génie civil et d'harmoniser "
            "les programmes des deux établissements",
            "type_convention": "Académique",
            "partenaire": "Université Saaba-Nord",
            "date_signature": "2026-07-20",
            "date_effet": "2026-09-01",
            "duree_mois": 48,
            "date_fin": "2030-09-01",
            "tacite_reconduction": True,
            "responsable_suivi": "Issouf Sawadogo",
        },
    },
    {
        "fichier": "val_02_stage_entreprise.pdf",
        "texte": [
            ("T", "CONVENTION DE STAGE"),
            ("C", "Réf. ST/2iE/2026/0312"),
            (
                "P",
                "La présente convention règle les rapports entre la société Kanazoé "
                "Ingénierie SARL, ci-après « l'entreprise d'accueil », l'Institut 2iE, "
                "« l'établissement », et l'étudiant Boris Kaboré (fictif), « le stagiaire ».",
            ),
            ("H", "1. Objet du stage"),
            (
                "P",
                "Le stage a pour objet la mise en pratique des enseignements du master en "
                "hydraulique par la participation au dimensionnement de réseaux d'assainissement.",
            ),
            ("H", "2. Dates"),
            (
                "P",
                "Le stage se déroule du 02/03/2026 au 31/08/2026, soit une période de 6 mois. "
                "La présente convention ne peut faire l'objet d'aucune reconduction.",
            ),
            ("H", "3. Encadrement"),
            (
                "P",
                "Le tuteur pédagogique désigné par l'établissement est Mme Fatou Zongo "
                "(fictif). L'entreprise désigne un maître de stage.",
            ),
            ("P", "Signée à Ouagadougou le 16/02/2026."),
            ("S", ["L'entreprise", "L'établissement", "Le stagiaire"]),
        ],
        "attendu": {
            "reference": "ST/2iE/2026/0312",
            "intitule": "Convention de stage",
            "objet": "la mise en pratique des enseignements du master en hydraulique par la "
            "participation au dimensionnement de réseaux d'assainissement",
            "type_convention": "Stage",
            "partenaire": "Kanazoé Ingénierie SARL",
            "date_signature": "2026-02-16",
            "date_effet": "2026-03-02",
            "duree_mois": 6,
            "date_fin": "2026-08-31",
            "tacite_reconduction": False,
            "responsable_suivi": "Fatou Zongo",
        },
    },
    {
        "fichier": "val_03_protocole_accord.pdf",
        "texte": [
            ("T", "PROTOCOLE D'ACCORD"),
            (
                "P",
                "Le Laboratoire Sahel Énergies Nouvelles (LSEN), association scientifique "
                "basée à Niamey (Niger), et l'Institut 2iE ont décidé de rapprocher leurs "
                "équipes.",
            ),
            ("H", "But"),
            (
                "P",
                "Le protocole vise la conduite de recherches communes sur le stockage de "
                "l'énergie solaire par batteries de seconde vie.",
            ),
            ("H", "Validité"),
            (
                "P",
                "Le protocole est valable pour une période de 24 mois à compter du "
                "1er janvier 2027. Il pourra être prolongé par avenant.",
            ),
            ("P", "Niamey, le 14 décembre 2026"),
            ("S", ["Pour le LSEN", "Pour le 2iE"]),
        ],
        "attendu": {
            "reference": None,
            "intitule": "Protocole d'accord",
            "objet": "la conduite de recherches communes sur le stockage de l'énergie solaire "
            "par batteries de seconde vie",
            "type_convention": "Recherche",
            "partenaire": "Laboratoire Sahel Énergies Nouvelles",
            "date_signature": "2026-12-14",
            "date_effet": "2027-01-01",
            "duree_mois": 24,
            "date_fin": "2029-01-01",
            "tacite_reconduction": False,
            "responsable_suivi": None,
        },
    },
    {
        "fichier": "val_04_contrat_recherche.pdf",
        "texte": [
            ("C", "Contrat n° CR-2026-044"),
            ("T", "CONTRAT DE COLLABORATION DE RECHERCHE"),
            (
                "P",
                "ENTRE : la société Burkina Agro-Solutions SA, au capital de 50 000 000 F CFA, "
                "dont le siège est à Bobo-Dioulasso, d'une part ; ET : l'Institut 2iE, d'autre "
                "part.",
            ),
            ("H", "ARTICLE 1 - OBJET DU CONTRAT"),
            (
                "P",
                "Le présent contrat a pour objet l'étude de l'irrigation goutte-à-goutte "
                "alimentée par pompage solaire dans les périmètres maraîchers.",
            ),
            ("H", "ARTICLE 7 - DURÉE"),
            (
                "P",
                "Le contrat prend effet le 1er février 2026 et expire le 31 janvier 2028. "
                "En cas de manquement, la partie lésée adresse une mise en demeure ; le "
                "contrat est résilié si le manquement persiste au-delà d'un délai de 30 jours.",
            ),
            ("P", "Fait en trois exemplaires, à Bobo-Dioulasso, le 22 janvier 2026."),
            ("S", ["Pour la société", "Pour le 2iE"]),
        ],
        "attendu": {
            "reference": "CR-2026-044",
            "intitule": "Contrat de collaboration de recherche",
            "objet": "l'étude de l'irrigation goutte-à-goutte alimentée par pompage solaire dans "
            "les périmètres maraîchers",
            "type_convention": "Recherche",
            "partenaire": "Burkina Agro-Solutions SA",
            "date_signature": "2026-01-22",
            "date_effet": "2026-02-01",
            "duree_mois": 24,
            "date_fin": "2028-01-31",
            "tacite_reconduction": None,
            "responsable_suivi": None,
        },
    },
    {
        "fichier": "val_05_formation_ministere.pdf",
        "texte": [
            ("C", "N° 045/MEA/SG/DFP/2026"),
            ("T", "CONVENTION DE FORMATION CONTINUE"),
            (
                "P",
                "Vu le plan national de renforcement des capacités du secteur de l'eau, le "
                "Ministère fictif de l'Eau et de l'Assainissement, représenté par son "
                "Secrétaire général, et l'Institut 2iE conviennent de ce qui suit.",
            ),
            ("H", "Article premier"),
            (
                "P",
                "L'Institut assure chaque année la formation de quarante techniciens du "
                "ministère à la gestion des stations de traitement d'eau potable.",
            ),
            ("H", "Article 2"),
            (
                "P",
                "La présente convention est conclue pour un an à compter de sa signature et "
                "est renouvelable par tacite reconduction pour des périodes d'un an.",
            ),
            (
                "P",
                "Le coordonnateur de la convention pour l'Institut est M. Issouf Sawadogo "
                "(fictif).",
            ),
            ("P", "Ouagadougou, le 05 mai 2026"),
            ("S", ["Le Secrétaire général", "Le Directeur général du 2iE"]),
        ],
        "attendu": {
            "reference": "045/MEA/SG/DFP/2026",
            "intitule": "Convention de formation continue",
            "objet": "la formation de quarante techniciens du ministère à la gestion des stations "
            "de traitement d'eau potable",
            "type_convention": "Formation",
            "partenaire": "Ministère fictif de l'Eau et de l'Assainissement",
            "date_signature": "2026-05-05",
            "date_effet": "2026-05-05",
            "duree_mois": 12,
            "date_fin": "2027-05-05",
            "tacite_reconduction": True,
            "responsable_suivi": "Issouf Sawadogo",
        },
    },
    {
        "fichier": "val_06_mobilite.pdf",
        "texte": [
            ("T", "ACCORD INTERINSTITUTIONNEL DE MOBILITÉ"),
            ("C", "Référence : MOB-2026-017"),
            (
                "P",
                "Établissements partenaires : Institut 2iE (Burkina Faso) et École Supérieure "
                "Polytechnique de Kayes (Mali), dite ESPK.",
            ),
            ("H", "Activités couvertes"),
            (
                "P",
                "L'accord organise la mobilité semestrielle de cinq étudiants et de deux "
                "enseignants par an dans chaque sens.",
            ),
            ("H", "Période"),
            (
                "P",
                "Il couvre trois années académiques, de 2026-2027 à 2028-2029, et débute le "
                "1er octobre 2026.",
            ),
            ("P", "Date de signature : 18/06/2026"),
            ("S", ["Institut 2iE", "ESPK"]),
        ],
        "attendu": {
            "reference": "MOB-2026-017",
            "intitule": "Accord interinstitutionnel de mobilité",
            "objet": "la mobilité semestrielle de cinq étudiants et de deux enseignants par an "
            "dans chaque sens",
            "type_convention": "Mobilité",
            "partenaire": "École Supérieure Polytechnique de Kayes",
            "date_signature": "2026-06-18",
            "date_effet": "2026-10-01",
            "duree_mois": 36,
            "date_fin": "2029-10-01",
            "tacite_reconduction": None,
            "responsable_suivi": None,
        },
    },
    {
        "fichier": "val_07_lettre_accord.pdf",
        "texte": [
            ("P", "Ouagadougou, le 9 avril 2026"),
            ("P", "Objet : lettre d'accord de partenariat"),
            ("P", "Madame la Directrice,"),
            (
                "P",
                "Par la présente, la Fondation Nong-Taaba confirme son accord pour soutenir "
                "les ateliers d'entrepreneuriat vert organisés par le 2iE au profit de ses "
                "étudiants. Ce soutien prend effet le 1er mai 2026 et vaut pour dix-huit mois.",
            ),
            ("P", "Notre interlocutrice au sein de l'Institut sera Mme Fatou Zongo (fictif)."),
            ("P", "Veuillez agréer, Madame la Directrice, nos salutations distinguées."),
            ("P", "Le Président de la Fondation Nong-Taaba, Abdoulaye Tiendrébéogo (fictif)"),
        ],
        "attendu": {
            "reference": None,
            "intitule": "Lettre d'accord de partenariat",
            "objet": "soutenir les ateliers d'entrepreneuriat vert organisés par le 2iE au profit "
            "de ses étudiants",
            "type_convention": "Formation",
            "partenaire": "Fondation Nong-Taaba",
            "date_signature": "2026-04-09",
            "date_effet": "2026-05-01",
            "duree_mois": 18,
            "date_fin": "2027-11-01",
            "tacite_reconduction": None,
            "responsable_suivi": "Fatou Zongo",
        },
    },
    {
        "fichier": "val_08_convention_longue.pdf",
        "texte": [
            ("C", "Convention n° CONV-2026-108"),
            ("T", "CONVENTION DE PARTENARIAT POUR L'ACCÈS À L'EAU EN MILIEU RURAL"),
            (
                "P",
                "Entre l'ONG Eau Vive du Kénédougou, d'une part, et l'Institut 2iE, d'autre "
                "part, il est convenu ce qui suit.",
            ),
            ("H", "Article 1 - Objet"),
            (
                "P",
                "La convention a pour objet la réalisation d'études de faisabilité de forages "
                "équipés de pompes à motricité humaine dans vingt villages.",
            ),
            ("H", "Article 4 - Préavis"),
            (
                "P",
                "Chaque partie peut se retirer moyennant un préavis de six (6) mois notifié par "
                "écrit.",
            ),
            ("H", "Article 5 - Délais de paiement"),
            ("P", "Les factures sont réglées dans un délai de quinze jours."),
            ("H", "Article 9 - Durée"),
            (
                "P",
                "La convention prend effet le 15 mars 2026. Elle est conclue pour deux ans et "
                "se renouvelle par tacite reconduction, sauf dénonciation.",
            ),
            ("P", "Fait à Orodara, le 2 mars 2026."),
            ("S", ["Pour l'ONG", "Pour le 2iE"]),
        ],
        "attendu": {
            "reference": "CONV-2026-108",
            "intitule": "Convention de partenariat pour l'accès à l'eau en milieu rural",
            "objet": "la réalisation d'études de faisabilité de forages équipés de pompes à "
            "motricité humaine dans vingt villages",
            "type_convention": "Recherche",
            "partenaire": "Eau Vive du Kénédougou",
            "date_signature": "2026-03-02",
            "date_effet": "2026-03-15",
            "duree_mois": 24,
            "date_fin": "2028-03-15",
            "tacite_reconduction": True,
            "responsable_suivi": None,
        },
    },
    {
        "fichier": "val_09_dates_en_lettres.pdf",
        "texte": [
            ("T", "CONVENTION D'ACCUEIL DE DOCTORANTS"),
            (
                "P",
                "Les soussignés, l'Institut 2iE et le Centre de Recherche Agronomique de "
                "Fada (CRAF), établissement public, conviennent des dispositions suivantes.",
            ),
            ("H", "Objet"),
            (
                "P",
                "Accueillir au CRAF des doctorants du 2iE travaillant sur la fertilité des "
                "sols dégradés.",
            ),
            ("H", "Entrée en vigueur"),
            (
                "P",
                "La convention entre en vigueur le premier juin deux mille vingt-six, pour "
                "une durée de cinq ans.",
            ),
            ("P", "Fait à Fada N'Gourma, le vingt-cinq mai deux mille vingt-six."),
            ("S", ["Pour le CRAF", "Pour le 2iE"]),
        ],
        "attendu": {
            "reference": None,
            "intitule": "Convention d'accueil de doctorants",
            "objet": "Accueillir au CRAF des doctorants du 2iE travaillant sur la fertilité des "
            "sols dégradés",
            "type_convention": "Recherche",
            "partenaire": "Centre de Recherche Agronomique de Fada",
            "date_signature": "2026-05-25",
            "date_effet": "2026-06-01",
            "duree_mois": 60,
            "date_fin": "2031-06-01",
            "tacite_reconduction": None,
            "responsable_suivi": None,
        },
    },
    {
        "fichier": "val_10_formats_dates.pdf",
        "texte": [
            ("C", "Ref : CONV-2026-110"),
            ("T", "ACCORD DE PARTENARIAT TECHNIQUE"),
            (
                "P",
                "Partie A : Société Sahélienne de Télédétection (SST), Dakar. Partie B : "
                "Institut 2iE, Ouagadougou.",
            ),
            ("H", "Objet"),
            (
                "P",
                "Mise à disposition d'images satellitaires pour les travaux pratiques de "
                "cartographie des étudiants.",
            ),
            ("H", "Durée"),
            ("P", "Début : 2026-07-15. Durée : 30 mois."),
            ("P", "Signé le 15.07.2026"),
            ("S", ["Partie A", "Partie B"]),
        ],
        "attendu": {
            "reference": "CONV-2026-110",
            "intitule": "Accord de partenariat technique",
            "objet": "Mise à disposition d'images satellitaires pour les travaux pratiques de "
            "cartographie des étudiants",
            "type_convention": "Formation",
            "partenaire": "Société Sahélienne de Télédétection",
            "date_signature": "2026-07-15",
            "date_effet": "2026-07-15",
            "duree_mois": 30,
            "date_fin": "2029-01-15",
            "tacite_reconduction": None,
            "responsable_suivi": None,
        },
    },
    {
        "fichier": "val_11_lendemain_signature.pdf",
        "texte": [
            ("C", "CONVENTION N° CONV-2026-111"),
            ("T", "CONVENTION D'ÉCHANGE DE PERSONNELS"),
            ("P", "Entre l'Institut 2iE d'une part et l'Université Lomé-Est d'autre part,"),
            ("H", "Article 1"),
            (
                "P",
                "La présente convention a pour objet l'échange d'enseignants-chercheurs pour "
                "des séjours d'enseignement de deux à quatre semaines.",
            ),
            ("H", "Article 2"),
            (
                "P",
                "Elle entre en vigueur le lendemain de sa signature et demeure valable trois "
                "(3) ans.",
            ),
            ("P", "Fait à Lomé, le 30 septembre 2026."),
            ("S", ["Pour l'Université Lomé-Est", "Pour le 2iE"]),
        ],
        "attendu": {
            "reference": "CONV-2026-111",
            "intitule": "Convention d'échange de personnels",
            "objet": "l'échange d'enseignants-chercheurs pour des séjours d'enseignement de deux "
            "à quatre semaines",
            "type_convention": "Mobilité",
            "partenaire": "Université Lomé-Est",
            "date_signature": "2026-09-30",
            "date_effet": "2026-10-01",
            "duree_mois": 36,
            "date_fin": "2029-10-01",
            "tacite_reconduction": None,
            "responsable_suivi": None,
        },
    },
    {
        "fichier": "val_12_point_focal.pdf",
        "texte": [
            ("C", "Convention n° CONV-2026-112"),
            ("T", "CONVENTION DE PARTENARIAT"),
            (
                "P",
                "Entre la Commune de Ziniaré, représentée par son Maire, d'une part, et "
                "l'Institut 2iE, d'autre part.",
            ),
            ("H", "Article 1 - Objet"),
            (
                "P",
                "La présente convention a pour objet l'accompagnement de la commune dans la "
                "conception de son plan de gestion des déchets solides.",
            ),
            ("H", "Article 2 - Point focal"),
            (
                "P",
                "Chaque partie désigne un point focal. Pour l'Institut : M. Issouf Sawadogo "
                "(fictif). Pour la commune : M. Rasmané Ilboudo (fictif).",
            ),
            ("H", "Article 3 - Durée"),
            (
                "P",
                "La convention prend effet le 1er novembre 2026 pour une durée de douze (12) "
                "mois, renouvelable par tacite reconduction.",
            ),
            ("P", "Fait à Ziniaré, le 20 octobre 2026."),
            ("S", ["Le Maire", "Le Directeur général"]),
        ],
        "attendu": {
            "reference": "CONV-2026-112",
            "intitule": "Convention de partenariat",
            "objet": "l'accompagnement de la commune dans la conception de son plan de gestion "
            "des déchets solides",
            "type_convention": "Recherche",
            "partenaire": "Commune de Ziniaré",
            "date_signature": "2026-10-20",
            "date_effet": "2026-11-01",
            "duree_mois": 12,
            "date_fin": "2027-11-01",
            "tacite_reconduction": True,
            "responsable_suivi": "Issouf Sawadogo",
        },
    },
    {
        "fichier": "val_13_responsable_inconnu.pdf",
        "texte": [
            ("C", "Convention n° CONV-2026-113"),
            ("T", "CONVENTION DE STAGES ET D'INSERTION PROFESSIONNELLE"),
            (
                "P",
                "Entre l'Institut 2iE, d'une part, et Faso Énergie Distribution SA (FED), "
                "d'autre part.",
            ),
            ("H", "Article 1 - Objet"),
            (
                "P",
                "La présente convention a pour objet l'accueil en stage de fin d'études de "
                "dix élèves ingénieurs par an et leur accompagnement vers l'emploi.",
            ),
            ("H", "Article 2 - Durée"),
            ("P", "Elle prend effet le 1er janvier 2027 pour une durée de trois (3) ans."),
            ("H", "Article 3 - Suivi"),
            (
                "P",
                "Le suivi est assuré pour l'Institut par Dr Salif Compaoré (fictif), chef du "
                "service des stages.",
            ),
            ("P", "Fait à Ouagadougou, le 10 décembre 2026."),
            ("S", ["Pour FED", "Pour le 2iE"]),
        ],
        "attendu": {
            "reference": "CONV-2026-113",
            "intitule": "Convention de stages et d'insertion professionnelle",
            "objet": "l'accueil en stage de fin d'études de dix élèves ingénieurs par an et leur "
            "accompagnement vers l'emploi",
            "type_convention": "Stage",
            "partenaire": "Faso Énergie Distribution SA",
            "date_signature": "2026-12-10",
            "date_effet": "2027-01-01",
            "duree_mois": 36,
            "date_fin": "2030-01-01",
            "tacite_reconduction": None,
            "responsable_suivi": "Salif Compaoré",
        },
    },
    {
        "fichier": "val_14_mois_en_lettres.pdf",
        "texte": [
            ("C", "CONV-2026-114"),
            ("T", "CONVENTION SPÉCIFIQUE DE RECHERCHE"),
            (
                "P",
                "Entre l'Institut 2iE et l'Agence fictive de Météorologie du Sahel (AMS), "
                "ci-après les Parties,",
            ),
            ("H", "Article 1 - Objet"),
            (
                "P",
                "La présente convention a pour objet la modélisation des pluies extrêmes et "
                "de leurs effets sur les crues urbaines.",
            ),
            ("H", "Article 2 - Durée"),
            (
                "P",
                "Elle est conclue pour une durée de dix-huit (18) mois à partir du 1er avril "
                "2026. Elle ne se renouvelle pas tacitement.",
            ),
            ("P", "Fait à Ouagadougou, le 25 mars 2026."),
            ("S", ["Pour l'AMS", "Pour le 2iE"]),
        ],
        "attendu": {
            "reference": "CONV-2026-114",
            "intitule": "Convention spécifique de recherche",
            "objet": "la modélisation des pluies extrêmes et de leurs effets sur les crues "
            "urbaines",
            "type_convention": "Recherche",
            "partenaire": "Agence fictive de Météorologie du Sahel",
            "date_signature": "2026-03-25",
            "date_effet": "2026-04-01",
            "duree_mois": 18,
            "date_fin": "2027-10-01",
            "tacite_reconduction": False,
            "responsable_suivi": None,
        },
    },
    {
        "fichier": "val_15_deux_signatures.pdf",
        "texte": [
            ("C", "Référence : 2iE/DRI/2026-115"),
            ("T", "ACCORD DE COOPÉRATION PÉDAGOGIQUE"),
            (
                "P",
                "L'Institut 2iE et l'Institut Supérieur des Métiers du Bâtiment de Bamako "
                "(ISMBB) s'engagent par le présent accord.",
            ),
            ("H", "Finalité"),
            (
                "P",
                "Co-construire un diplôme de licence professionnelle en efficacité "
                "énergétique des bâtiments.",
            ),
            ("H", "Vigueur et durée"),
            (
                "P",
                "L'accord prend effet à la date de la dernière signature et vaut pour quatre "
                "années universitaires.",
            ),
            (
                "S2",
                [
                    ("Pour l'ISMBB", "Bamako, le 3 août 2026"),
                    ("Pour le 2iE", "Ouagadougou, le 11 août 2026"),
                ],
            ),
        ],
        "attendu": {
            "reference": "2iE/DRI/2026-115",
            "intitule": "Accord de coopération pédagogique",
            "objet": "Co-construire un diplôme de licence professionnelle en efficacité "
            "énergétique des bâtiments",
            "type_convention": "Académique",
            "partenaire": "Institut Supérieur des Métiers du Bâtiment de Bamako",
            "date_signature": "2026-08-11",
            "date_effet": "2026-08-11",
            "duree_mois": 48,
            "date_fin": "2030-08-11",
            "tacite_reconduction": None,
            "responsable_suivi": None,
        },
    },
]
