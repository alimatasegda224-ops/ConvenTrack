/**
 * Types partagés avec l'API (dictionnaire des données, L2 partie 5.2).
 * À terme, ils seront générés depuis la documentation OpenAPI de FastAPI.
 */

export type Profil =
  'GESTIONNAIRE' | 'RESPONSABLE_SUIVI' | 'JURISTE' | 'DIRECTION' | 'ADMINISTRATEUR'

export type StatutConvention =
  'BROUILLON' | 'EN_VALIDATION' | 'ACTIVE' | 'A_RENOUVELER' | 'EXPIREE' | 'RESILIEE'

export type StatutEngagement = 'A_REALISER' | 'REALISE' | 'EN_RETARD'

export interface Utilisateur {
  id: number
  identifiant: string
  nom: string
  prenom: string
  profil: Profil
}

export interface UtilisateurAdministration extends Utilisateur {
  courriel: string
  actif: boolean
}

export interface EntreeHistorique {
  id: number
  entite: string
  entiteId: number
  action: string
  details: string | null
  creeLe: string
  utilisateur: { id: number; nom: string; prenom: string } | null
}

export interface NouvelUtilisateur {
  identifiant: string
  courriel: string
  nom: string
  prenom: string
  motDePasse: string
  profil: Profil
}

export type ModificationUtilisateur = Omit<NouvelUtilisateur, 'identifiant' | 'motDePasse'>

export interface Partenaire {
  id: number
  nom: string
  sigle?: string
  typeOrganisation: string
  pays: string
  ville?: string
  siteWeb?: string
  /** Contact(s) chez le partenaire : nom, fonction, courriel (données personnelles, L2 5.3). */
  contacts?: string
}

/** Données envoyées par POST /api/partenaires (US-03). */
export interface NouveauPartenaire {
  nom: string
  sigle?: string
  typeOrganisation: string
  pays: string
  ville?: string
  siteWeb?: string
  contacts?: string
  /** Vrai seulement après l'avertissement de doublon, si l'utilisateur confirme (critère d'US-03). */
  confirmerDoublon?: boolean
}

/** Fiche partenaire (US-16) : le partenaire et les conventions visibles par l'utilisateur. */
export interface FichePartenaire {
  partenaire: Partenaire
  conventions: Convention[]
}

export interface Convention {
  id: number
  reference: string
  intitule: string
  objet?: string
  type: string
  dateSignature?: string // AAAA-MM-JJ
  dateEffet: string
  dateFin: string
  dureeMois?: number
  taciteReconduction: boolean
  statut: StatutConvention
  confidentielle: boolean
  partenaires: Partenaire[]
  responsableSuiviId: number
  /** Versions successives du PDF (US-05) ; présentes sur la fiche, pas dans la liste. */
  versions?: VersionDocument[]
}

/** Une version du PDF d'une convention (table version_document, RG-08). */
export interface VersionDocument {
  numero: number
  nomFichier: string
  dateDepot: string
  estReference: boolean
}

/** Données envoyées par POST /api/conventions (US-04) ; le statut BROUILLON est posé par l'API. */
export interface NouvelleConvention {
  reference: string
  intitule: string
  objet?: string
  type: string
  partenaireIds: number[]
  responsableSuiviId: number
  dateSignature?: string
  dateEffet: string
  dureeMois?: number
  dateFin: string
  taciteReconduction: boolean
  confidentielle: boolean
}

/** Un champ proposé par le composant IA (L2 partie 7) : valeur et extrait du PDF d'où elle vient. */
export interface ChampPropose<T> {
  valeur: T | null
  extrait: string | null
}

/** Réponse de POST /api/conventions/extraction (US-09). */
export interface MetadonneesProposees {
  dateSignature: ChampPropose<string>
  dateEffet: ChampPropose<string>
  dateFin: ChampPropose<string>
  dureeMois: ChampPropose<number>
  objet: ChampPropose<string>
  partenaire: ChampPropose<string>
  reference: ChampPropose<string>
  /** Proposés par le modèle d'IA local seulement (vides avec les règles seules). */
  intitule: ChampPropose<string>
  typeConvention: ChampPropose<string>
  taciteReconduction: ChampPropose<boolean>
  /** Prénom et nom du responsable de suivi cité dans le PDF. */
  responsableSuivi: ChampPropose<string>
  avertissements: string[]
}

/**
 * Réponse de GET /api/alertes/echeances (US-08, SEQ-1).
 * Le L2 prévoit {aRenouveler, expirees} ; l'écran M3 a besoin en plus du délai d'alerte
 * et de l'heure de la dernière mise à jour des statuts (pastille 1 de la maquette).
 */
export interface Echeances {
  aRenouveler: Convention[]
  expirees: Convention[]
  delaiAlerteJours: number
  /** Date et heure de la dernière mise à jour des statuts (AAAA-MM-JJTHH:MM). */
  derniereMiseAJour: string
}

export interface StatutNotificationsCourriel {
  smtpConfigure: boolean
  destinataireTestActif: boolean
}

/** Engagement pris dans une convention (table engagement, US-12). */
export interface Engagement {
  id: number
  conventionId: number
  /** Partie qui s'engage : 2iE ou un partenaire. */
  partieConcernee: string
  description: string
  echeance: string // AAAA-MM-JJ
  statut: StatutEngagement
}

/** Données envoyées par POST /api/conventions/{id}/engagements ; le statut A_REALISER est posé par l'API. */
export interface NouvelEngagement {
  partieConcernee: string
  description: string
  echeance: string
}

export type TypeActivite = 'MOBILITE' | 'STAGE' | 'PROJET' | 'EVENEMENT'

/** Activité réalisée (table activite_suivi, US-14) : un nombre de bénéficiaires, jamais de noms. */
export interface Activite {
  id: number
  conventionId: number
  type: TypeActivite
  dateActivite: string
  description?: string
  nbBeneficiaires: number
}

/** Données envoyées par POST /api/conventions/{id}/activites. */
export interface NouvelleActivite {
  type: TypeActivite
  dateActivite: string
  description?: string
  nbBeneficiaires: number
}

/** Une ligne de « Mes conventions » (M4) : la convention et le compte de ses engagements. */
export interface ConventionSuivie {
  convention: Convention
  nbEngagements: number
  nbEnRetard: number
}

/** Suivi d'une convention (M4) : ses engagements et ses activités réalisées. */
export interface SuiviConvention {
  convention: Convention
  engagements: Engagement[]
  activites: Activite[]
}

/** Un comptage d'indicateur : libellé (type, pays) et nombre de conventions. */
export interface Comptage {
  libelle: string
  nombre: number
}

/**
 * Réponse de GET /api/indicateurs (US-10, maquette M5) : uniquement des comptages.
 * Les conventions confidentielles sont comptées mais jamais détaillées (ENF-02).
 */
export interface Indicateurs {
  /** Date des données (AAAA-MM-JJ). */
  dateDonnees: string
  parStatut: Record<StatutConvention, number>
  /** Conventions en vigueur (Active ou À renouveler) par type, du plus grand au plus petit. */
  parType: Comptage[]
  /** Conventions en vigueur par pays du partenaire ; une convention compte une fois par pays. */
  parPays: Comptage[]
  nbPartenaires: number
  nbConfidentielles: number
}

/** Format commun des erreurs de l'API (L2 partie 4.1). */
export interface ErreurApi {
  code: string
  message: string
  champs?: string[]
  /** Pour un doublon (409) : identifiant de la fiche existante, pour y renvoyer l'utilisateur. */
  idExistant?: number
}

export interface PageResultats<T> {
  elements: T[]
  total: number
  page: number
}
