import type { StatutConvention } from '../api/types'

const LIBELLES: Record<StatutConvention, string> = {
  BROUILLON: 'Brouillon',
  EN_VALIDATION: 'En validation',
  ACTIVE: 'Active',
  A_RENOUVELER: 'À renouveler',
  EXPIREE: 'Expirée',
  RESILIEE: 'Résiliée',
}

/** Statut en couleur (maquette M1). */
export function BadgeStatut({ statut }: { statut: StatutConvention }) {
  return <span className={`badge badge-${statut.toLowerCase()}`}>{LIBELLES[statut]}</span>
}
