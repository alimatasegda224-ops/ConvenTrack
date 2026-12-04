import type { StatutConvention } from '../api/types'

/** Libellés affichés des statuts de convention (énumération StatutConvention du L2). */
export const LIBELLES_STATUT: Record<StatutConvention, string> = {
  BROUILLON: 'Brouillon',
  EN_VALIDATION: 'En validation',
  ACTIVE: 'Active',
  A_RENOUVELER: 'À renouveler',
  EXPIREE: 'Expirée',
  RESILIEE: 'Résiliée',
}
