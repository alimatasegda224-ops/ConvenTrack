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

export interface Partenaire {
  id: number
  nom: string
  sigle?: string
  typeOrganisation: string
  pays: string
  ville?: string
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
  avertissements: string[]
}

/** Format commun des erreurs de l'API (L2 partie 4.1). */
export interface ErreurApi {
  code: string
  message: string
  champs?: string[]
}

export interface PageResultats<T> {
  elements: T[]
  total: number
  page: number
}
