import type { StatutConvention } from '../api/types'
import { IconeStatut } from './Icones'
import { LIBELLES_STATUT } from './libelles'

/** Statut d'une convention : une forme et un mot, jamais la couleur seule (charte du 06/12/2026). */
export function BadgeStatut({ statut }: { statut: StatutConvention }) {
  return (
    <span className={`badge badge-${statut.toLowerCase()}`}>
      <IconeStatut statut={statut} />
      {LIBELLES_STATUT[statut]}
    </span>
  )
}
