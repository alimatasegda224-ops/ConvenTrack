import type { StatutConvention, StatutEngagement, TypeActivite } from '../api/types'

/** Libellés affichés des statuts de convention (énumération StatutConvention du L2). */
export const LIBELLES_STATUT: Record<StatutConvention, string> = {
  BROUILLON: 'Brouillon',
  EN_VALIDATION: 'En validation',
  ACTIVE: 'Active',
  A_RENOUVELER: 'À renouveler',
  EXPIREE: 'Expirée',
  RESILIEE: 'Résiliée',
}

/** Libellés des statuts d'engagement (énumération StatutEngagement, RG-10). */
export const LIBELLES_STATUT_ENGAGEMENT: Record<StatutEngagement, string> = {
  A_REALISER: 'À réaliser',
  EN_RETARD: 'En retard',
  REALISE: 'Réalisé',
}

/** Libellés des types d'activité (colonne activite_suivi.type). */
export const LIBELLES_TYPE_ACTIVITE: Record<TypeActivite, string> = {
  MOBILITE: 'Mobilité',
  STAGE: 'Stage',
  PROJET: 'Projet',
  EVENEMENT: 'Événement',
}
