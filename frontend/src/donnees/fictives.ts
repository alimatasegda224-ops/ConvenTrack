/**
 * Données fictives pour développer les écrans avant le backend (aucune donnée réelle, CDC § 7).
 * Noms suffixés « (fictif) », comme le jeu de démonstration du L2 (partie 5.3).
 * Le jeu contient 30 conventions, dont exactement 4 conventions de stage avec un partenaire
 * du Burkina Faso : c'est le scénario d'acceptation d'US-06 (L1 v2).
 */
import type {
  Activite,
  Compte,
  Convention,
  Engagement,
  MetadonneesProposees,
  Partenaire,
  StatutConvention,
  VersionDocument,
} from '../api/types'

export const TYPES_CONVENTION = ['Académique', 'Formation', 'Mobilité', 'Recherche', 'Stage']

/** Types d'organisation partenaire (colonne partenaire.type_organisation, L2 5.2). */
export const TYPES_ORGANISATION = ['Université', 'Entreprise', 'ONG', 'Administration', 'Autre']

export const PARTENAIRES_FICTIFS: Partenaire[] = [
  {
    id: 1,
    nom: 'Université Sahel-Nord (fictif)',
    sigle: 'USN',
    typeOrganisation: 'Université',
    pays: 'Burkina Faso',
    ville: 'Ouahigouya',
  },
  {
    id: 2,
    nom: 'Faso Énergie SA (fictif)',
    typeOrganisation: 'Entreprise',
    pays: 'Burkina Faso',
    ville: 'Ouagadougou',
  },
  {
    id: 3,
    nom: 'Institut Polytechnique Atlantique (fictif)',
    sigle: 'IPA',
    typeOrganisation: 'Université',
    pays: 'Sénégal',
    ville: 'Dakar',
  },
  {
    id: 4,
    nom: 'Eau Pour Tous (fictif)',
    sigle: 'EPT',
    typeOrganisation: 'ONG',
    pays: 'France',
    ville: 'Lyon',
  },
  {
    id: 5,
    nom: 'Université Alpha (fictif)',
    typeOrganisation: 'Université',
    pays: "Côte d'Ivoire",
    ville: 'Abidjan',
  },
  {
    id: 6,
    nom: 'Société Beta (fictif)',
    typeOrganisation: 'Entreprise',
    pays: 'Burkina Faso',
    ville: 'Bobo-Dioulasso',
  },
  {
    id: 7,
    nom: 'Agence Delta (fictif)',
    typeOrganisation: 'Administration',
    pays: 'Niger',
    ville: 'Niamey',
  },
  {
    id: 8,
    nom: 'École Zeta (fictif)',
    typeOrganisation: 'Université',
    pays: 'Mali',
    ville: 'Bamako',
  },
  {
    id: 9,
    nom: 'Institut Gamma (fictif)',
    typeOrganisation: 'Université',
    pays: 'Bénin',
    ville: 'Cotonou',
  },
  {
    id: 10,
    nom: 'Université Epsilon (fictif)',
    typeOrganisation: 'Université',
    pays: 'Togo',
    ville: 'Lomé',
  },
]

// [référence, intitulé, type, partenaires, date d'effet, date de fin, statut, confidentielle, responsable]
type Ligne = [string, string, string, number[], string, string, StatutConvention, boolean, number]

const LIGNES: Ligne[] = [
  [
    'CONV-2024-001',
    'Accueil de stagiaires ingénieurs',
    'Stage',
    [2],
    '2024-01-15',
    '2027-01-14',
    'A_RENOUVELER',
    false,
    2,
  ],
  [
    'CONV-2023-014',
    'Mobilité enseignante',
    'Mobilité',
    [3],
    '2023-09-01',
    '2028-08-31',
    'ACTIVE',
    false,
    2,
  ],
  [
    'CONV-2025-007',
    "Projet de recherche sur l'assainissement",
    'Recherche',
    [4],
    '2025-03-01',
    '2030-01-15',
    'ACTIVE',
    true,
    7,
  ],
  [
    'CONV-2021-003',
    'Double diplôme master eau',
    'Académique',
    [1],
    '2021-10-01',
    '2024-09-30',
    'EXPIREE',
    false,
    2,
  ],
  [
    'CONV-2026-002',
    "Stages de fin d'études 2026",
    'Stage',
    [2, 1],
    '2026-06-01',
    '2027-05-31',
    'BROUILLON',
    false,
    7,
  ],
  [
    'CONV-2025-014',
    "Mobilité d'étudiants en master",
    'Mobilité',
    [5],
    '2025-01-15',
    '2028-01-14',
    'ACTIVE',
    false,
    2,
  ],
  [
    'CONV-2022-019',
    'Formation continue des techniciens',
    'Formation',
    [7],
    '2022-09-16',
    '2026-09-15',
    'EXPIREE',
    false,
    7,
  ],
  [
    'CONV-2024-031',
    'Stages en administration publique',
    'Stage',
    [7],
    '2024-02-01',
    '2027-01-31',
    'A_RENOUVELER',
    false,
    7,
  ],
  [
    'CONV-2026-005',
    'Double diplôme génie civil',
    'Académique',
    [8],
    '2026-09-01',
    '2031-08-31',
    'EN_VALIDATION',
    false,
    2,
  ],
  [
    'CONV-2023-007',
    "Projet de recherche sur l'eau",
    'Recherche',
    [9],
    '2023-07-01',
    '2027-06-30',
    'ACTIVE',
    false,
    7,
  ],
  [
    'CONV-2026-008',
    "Échange d'enseignants",
    'Mobilité',
    [10],
    '2026-10-01',
    '2029-09-30',
    'BROUILLON',
    false,
    2,
  ],
  [
    'CONV-2025-021',
    'Stages en maintenance industrielle',
    'Stage',
    [6],
    '2025-02-01',
    '2028-01-31',
    'ACTIVE',
    false,
    7,
  ],
  [
    'CONV-2020-011',
    'Cotutelle de thèses',
    'Recherche',
    [3, 5],
    '2020-11-01',
    '2025-10-31',
    'EXPIREE',
    false,
    2,
  ],
  [
    'CONV-2024-044',
    'Formation aux énergies renouvelables',
    'Formation',
    [2],
    '2024-05-01',
    '2029-04-30',
    'ACTIVE',
    false,
    7,
  ],
  [
    'CONV-2025-003',
    'Étude hydrologique confidentielle',
    'Recherche',
    [7],
    '2025-04-01',
    '2028-03-31',
    'ACTIVE',
    true,
    2,
  ],
  [
    'CONV-2023-026',
    'Licence professionnelle partagée',
    'Académique',
    [9],
    '2023-10-01',
    '2026-09-30',
    'RESILIEE',
    false,
    7,
  ],
  [
    'CONV-2026-011',
    'Mobilité doctorale',
    'Mobilité',
    [4],
    '2026-03-01',
    '2029-02-28',
    'EN_VALIDATION',
    false,
    7,
  ],
  [
    'CONV-2022-008',
    'Formation des formateurs',
    'Formation',
    [8],
    '2022-01-10',
    '2027-01-09',
    'A_RENOUVELER',
    false,
    2,
  ],
  [
    'CONV-2024-017',
    'Laboratoire commun sur les sols',
    'Recherche',
    [1, 3],
    '2024-09-01',
    '2029-08-31',
    'ACTIVE',
    false,
    7,
  ],
  [
    'CONV-2025-029',
    'Stages de terrain en hydraulique',
    'Stage',
    [1],
    '2025-06-01',
    '2026-05-31',
    'EXPIREE',
    false,
    2,
  ],
  [
    'CONV-2021-015',
    'Programme de bourses',
    'Académique',
    [5],
    '2021-09-01',
    '2026-08-31',
    'EXPIREE',
    false,
    7,
  ],
  [
    'CONV-2026-014',
    'Formation en gestion de projet',
    'Formation',
    [10],
    '2026-01-15',
    '2028-01-14',
    'ACTIVE',
    false,
    2,
  ],
  [
    'CONV-2023-033',
    'Mobilité administrative',
    'Mobilité',
    [7],
    '2023-03-01',
    '2027-01-28',
    'A_RENOUVELER',
    false,
    7,
  ],
  [
    'CONV-2024-052',
    'Chaire sur le climat',
    'Recherche',
    [4, 9],
    '2024-11-01',
    '2029-10-31',
    'ACTIVE',
    false,
    2,
  ],
  [
    'CONV-2025-036',
    'Stages au Sénégal',
    'Stage',
    [3],
    '2025-07-01',
    '2027-06-30',
    'ACTIVE',
    false,
    7,
  ],
  [
    'CONV-2022-027',
    'Master conjoint en environnement',
    'Académique',
    [10],
    '2022-09-01',
    '2027-08-31',
    'ACTIVE',
    false,
    2,
  ],
  [
    'CONV-2026-017',
    'Audit environnemental confidentiel',
    'Recherche',
    [6],
    '2026-02-01',
    '2027-01-31',
    'A_RENOUVELER',
    true,
    7,
  ],
  [
    'CONV-2023-041',
    'Formation en informatique',
    'Formation',
    [5],
    '2023-06-01',
    '2026-05-31',
    'RESILIEE',
    false,
    2,
  ],
  [
    'CONV-2024-060',
    'Mobilité sportive et culturelle',
    'Mobilité',
    [8],
    '2024-04-01',
    '2027-03-31',
    'ACTIVE',
    false,
    7,
  ],
  [
    'CONV-2025-042',
    'Accord-cadre de coopération',
    'Académique',
    [9, 1],
    '2025-12-01',
    '2030-11-30',
    'EN_VALIDATION',
    false,
    2,
  ],
]

/** Conventions avec clause de tacite reconduction (RG-06). */
const TACITES = ['CONV-2026-017', 'CONV-2023-007']

export const CONVENTIONS_FICTIVES: Convention[] = LIGNES.map(
  (
    [reference, intitule, type, ids, dateEffet, dateFin, statut, confidentielle, responsable],
    i,
  ) => ({
    id: i + 1,
    reference,
    intitule,
    type,
    dateEffet,
    dateFin,
    taciteReconduction: TACITES.includes(reference),
    statut,
    confidentielle,
    partenaires: ids.map((id) => PARTENAIRES_FICTIFS.find((p) => p.id === id)!),
    responsableSuiviId: responsable,
  }),
)

/**
 * Comptes fictifs du mode sans backend : les personas du L1 et un compte par autre profil.
 * Valeurs de démonstration uniquement ; les vrais mots de passe sont hachés côté API (ENF-01).
 */
export const MOT_DE_PASSE_DEMO = 'demo2026'

/** Mots de passe provisoires des comptes créés pendant la démonstration (US-02), par identifiant. */
export const MOTS_DE_PASSE_FICTIFS: Record<string, string> = {}

export const COMPTES_FICTIFS: Compte[] = [
  {
    id: 1,
    identifiant: 'awa',
    courriel: 'awa@fictif.2ie.test',
    nom: 'Ouattara (fictif)',
    prenom: 'Awa',
    profil: 'GESTIONNAIRE',
    actif: true,
  },
  {
    id: 2,
    identifiant: 'issouf',
    courriel: 'issouf@fictif.2ie.test',
    nom: 'Sawadogo (fictif)',
    prenom: 'Issouf',
    profil: 'RESPONSABLE_SUIVI',
    actif: true,
  },
  {
    id: 3,
    identifiant: 'mariam',
    courriel: 'mariam@fictif.2ie.test',
    nom: 'Kaboré (fictif)',
    prenom: 'Mariam',
    profil: 'DIRECTION',
    actif: true,
  },
  {
    id: 4,
    identifiant: 'juriste',
    courriel: 'juriste@fictif.2ie.test',
    nom: 'Traoré (fictif)',
    prenom: 'Paul',
    profil: 'JURISTE',
    actif: true,
  },
  {
    id: 5,
    identifiant: 'admin',
    courriel: 'admin@fictif.2ie.test',
    nom: 'Admin (fictif)',
    prenom: 'Compte',
    profil: 'ADMINISTRATEUR',
    actif: true,
  },
  {
    id: 6,
    identifiant: 'ancien',
    courriel: 'ancien@fictif.2ie.test',
    nom: 'Désactivé (fictif)',
    prenom: 'Compte',
    profil: 'GESTIONNAIRE',
    actif: false,
  },
  {
    id: 7,
    identifiant: 'fatou',
    courriel: 'fatou@fictif.2ie.test',
    nom: 'Zongo (fictif)',
    prenom: 'Fatou',
    profil: 'RESPONSABLE_SUIVI',
    actif: true,
  },
]

/** Responsables de suivi proposés dans le formulaire (profil RESPONSABLE_SUIVI actif). */
export const RESPONSABLES_FICTIFS = COMPTES_FICTIFS.filter(
  (c) => c.profil === 'RESPONSABLE_SUIVI' && c.actif,
)

/** Versions du PDF par convention (US-05) ; la convention n°1 a déjà sa version 1 de référence. */
/** Statuts atteints seulement après la signature : la convention a donc son PDF signé (RG-03). */
const STATUTS_SIGNES: StatutConvention[] = ['ACTIVE', 'A_RENOUVELER', 'EXPIREE', 'RESILIEE']

/**
 * Versions du PDF par convention (US-05). Chaque convention signée a sa version de référence ;
 * brouillons et conventions en validation n'en ont pas encore. CONV-2024-001 garde son fichier
 * du scénario d'US-05.
 */
export const VERSIONS_FICTIVES: Record<number, VersionDocument[]> = Object.fromEntries(
  CONVENTIONS_FICTIVES.filter((c) => STATUTS_SIGNES.includes(c.statut)).map((c) => [
    c.id,
    [
      {
        numero: 1,
        nomFichier: `${c.reference}_signee.pdf`,
        dateDepot: c.id === 1 ? '2024-01-10' : c.dateEffet,
        estReference: true,
      },
    ],
  ]),
)

/**
 * Proposition simulée du composant IA (US-09), en attendant le vrai module ia/ :
 * c'est le résultat attendu sur le PDF fictif CONV-07 du scénario d'acceptation
 * (« fait le 12 mars 2026 », « prend effet le 1er avril 2026 », « durée de trois (3) ans »).
 */
export const PROPOSITION_IA_DEMO: MetadonneesProposees = {
  reference: { valeur: 'CONV-2026-007', extrait: 'Convention n° CONV-2026-007' },
  dateSignature: { valeur: '2026-03-12', extrait: 'Fait à Ouagadougou, le 12 mars 2026' },
  dateEffet: { valeur: '2026-04-01', extrait: 'prend effet le 1er avril 2026' },
  dureeMois: { valeur: 36, extrait: 'pour une durée de trois (3) ans' },
  dateFin: { valeur: '2029-04-01', extrait: null },
  objet: {
    valeur: "Échange d'étudiants de master pendant un semestre",
    extrait: "Article 1 – Objet : échange d'étudiants de master pendant un semestre",
  },
  partenaire: {
    valeur: 'Université Alpha (fictif)',
    extrait: "Entre l'Institut 2iE et l'Université Alpha",
  },
  avertissements: [],
}

/** Paramètres de l'administrateur (table parametre) : délai d'alerte des échéances (RG-05, H-05). */
export const PARAMETRES_FICTIFS = { delaiAlerteJours: 60 }

/**
 * Engagements fictifs (US-12) : ceux de la maquette M4 (CONV-2023-007, responsable Fatou)
 * et deux conventions d'Issouf. Un engagement non réalisé dont l'échéance est passée
 * devient « En retard » à la lecture (RG-10), comme le fait l'API.
 */
export const ENGAGEMENTS_FICTIFS: Engagement[] = [
  {
    id: 1,
    conventionId: 10,
    partieConcernee: '2iE',
    description: 'Accueillir 2 doctorants',
    echeance: '2027-03-30',
    statut: 'A_REALISER',
  },
  {
    id: 2,
    conventionId: 10,
    partieConcernee: 'Institut Gamma (fictif)',
    description: 'Remettre le rapport annuel',
    echeance: '2026-11-15',
    statut: 'EN_RETARD',
  },
  {
    id: 3,
    conventionId: 10,
    partieConcernee: '2iE',
    description: 'Organiser le séminaire',
    echeance: '2026-10-10',
    statut: 'REALISE',
  },
  {
    id: 4,
    conventionId: 2,
    partieConcernee: '2iE',
    description: 'Accueillir 3 enseignants en mobilité',
    echeance: '2027-02-15',
    statut: 'A_REALISER',
  },
  {
    id: 5,
    conventionId: 2,
    partieConcernee: 'Institut Polytechnique Atlantique (fictif)',
    description: 'Envoyer la liste des enseignants retenus',
    echeance: '2026-11-20',
    statut: 'A_REALISER',
  },
  {
    id: 6,
    conventionId: 1,
    partieConcernee: 'Faso Énergie SA (fictif)',
    description: 'Accueillir 5 stagiaires ingénieurs',
    echeance: '2026-07-01',
    statut: 'REALISE',
  },
]

/** Activités réalisées fictives (US-14) : des nombres de bénéficiaires, jamais de noms. */
export const ACTIVITES_FICTIVES: Activite[] = [
  {
    id: 1,
    conventionId: 10,
    type: 'PROJET',
    dateActivite: '2026-06-12',
    description: 'Atelier commun de recherche',
    nbBeneficiaires: 12,
  },
  {
    id: 2,
    conventionId: 10,
    type: 'EVENEMENT',
    dateActivite: '2026-10-10',
    description: 'Séminaire annuel',
    nbBeneficiaires: 40,
  },
  {
    id: 3,
    conventionId: 1,
    type: 'STAGE',
    dateActivite: '2026-07-01',
    description: "Stages d'été",
    nbBeneficiaires: 5,
  },
]
