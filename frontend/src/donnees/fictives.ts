/**
 * Données fictives pour développer les écrans avant le backend (aucune donnée réelle, CDC § 7).
 * Noms suffixés « (fictif) », comme le jeu de démonstration du L2 (partie 5.3).
 */
import type { Convention, Partenaire, Utilisateur } from '../api/types'

export const PARTENAIRES_FICTIFS: Partenaire[] = [
  {
    id: 1,
    nom: 'Université Sahel-Nord (fictif)',
    sigle: 'USN',
    typeOrganisation: 'Université',
    pays: 'Burkina Faso',
    ville: 'Koudougou',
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
]

const [uk, sonabel, emd, esf] = PARTENAIRES_FICTIFS

export const CONVENTIONS_FICTIVES: Convention[] = [
  {
    id: 1,
    reference: 'CONV-2024-001',
    intitule: 'Accueil de stagiaires ingénieurs',
    type: 'Stage',
    dateEffet: '2024-01-15',
    dateFin: '2027-01-14',
    dureeMois: 36,
    taciteReconduction: false,
    statut: 'A_RENOUVELER',
    confidentielle: false,
    partenaires: [sonabel],
    responsableSuiviId: 2,
  },
  {
    id: 2,
    reference: 'CONV-2023-014',
    intitule: 'Mobilité enseignante',
    type: 'Mobilité',
    dateEffet: '2023-09-01',
    dateFin: '2028-08-31',
    dureeMois: 60,
    taciteReconduction: true,
    statut: 'ACTIVE',
    confidentielle: false,
    partenaires: [emd],
    responsableSuiviId: 2,
  },
  {
    id: 3,
    reference: 'CONV-2025-007',
    intitule: "Projet de recherche sur l'assainissement",
    type: 'Recherche',
    dateEffet: '2025-03-01',
    dateFin: '2030-01-15',
    taciteReconduction: false,
    statut: 'ACTIVE',
    confidentielle: true,
    partenaires: [esf],
    responsableSuiviId: 3,
  },
  {
    id: 4,
    reference: 'CONV-2021-003',
    intitule: 'Double diplôme master eau',
    type: 'Académique',
    dateEffet: '2021-10-01',
    dateFin: '2024-09-30',
    dureeMois: 36,
    taciteReconduction: false,
    statut: 'EXPIREE',
    confidentielle: false,
    partenaires: [uk],
    responsableSuiviId: 2,
  },
  {
    id: 5,
    reference: 'CONV-2026-002',
    intitule: "Stages de fin d'études 2026",
    type: 'Stage',
    dateEffet: '2026-06-01',
    dateFin: '2027-05-31',
    dureeMois: 12,
    taciteReconduction: false,
    statut: 'BROUILLON',
    confidentielle: false,
    partenaires: [sonabel, uk],
    responsableSuiviId: 3,
  },
]

/**
 * Comptes fictifs du mode sans backend : les personas du L1 et un compte par autre profil.
 * Valeurs de démonstration uniquement ; les vrais mots de passe sont hachés côté API (ENF-01).
 */
export const MOT_DE_PASSE_DEMO = 'demo2026'

export const COMPTES_FICTIFS: (Utilisateur & { actif: boolean })[] = [
  {
    id: 1,
    identifiant: 'awa',
    nom: 'Ouattara (fictif)',
    prenom: 'Awa',
    profil: 'GESTIONNAIRE',
    actif: true,
  },
  {
    id: 2,
    identifiant: 'issouf',
    nom: 'Sawadogo (fictif)',
    prenom: 'Issouf',
    profil: 'RESPONSABLE_SUIVI',
    actif: true,
  },
  {
    id: 3,
    identifiant: 'mariam',
    nom: 'Kaboré (fictif)',
    prenom: 'Mariam',
    profil: 'DIRECTION',
    actif: true,
  },
  {
    id: 4,
    identifiant: 'juriste',
    nom: 'Traoré (fictif)',
    prenom: 'Paul',
    profil: 'JURISTE',
    actif: true,
  },
  {
    id: 5,
    identifiant: 'admin',
    nom: 'Admin (fictif)',
    prenom: 'Compte',
    profil: 'ADMINISTRATEUR',
    actif: true,
  },
  {
    id: 6,
    identifiant: 'ancien',
    nom: 'Désactivé (fictif)',
    prenom: 'Compte',
    profil: 'GESTIONNAIRE',
    actif: false,
  },
]
