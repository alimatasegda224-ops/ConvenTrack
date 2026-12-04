import type { StatutConvention } from '../api/types'
import { LIBELLES_STATUT } from './libelles'

/** Statut en couleur (maquette M1). */
export function BadgeStatut({ statut }: { statut: StatutConvention }) {
  return <span className={`badge badge-${statut.toLowerCase()}`}>{LIBELLES_STATUT[statut]}</span>
}
