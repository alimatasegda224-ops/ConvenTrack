/**
 * Circuit des statuts d'une convention (US-07, RG-04, figure 5 du L2) :
 * brouillon → en validation → signée / active (ou retour en brouillon) ; résiliée depuis active.
 * « À renouveler » et « Expirée » sont posés par la mise à jour quotidienne (RG-05, RG-06),
 * jamais à la main.
 */
import type { StatutConvention } from '../api/types'

export const TRANSITIONS: Record<StatutConvention, StatutConvention[]> = {
  BROUILLON: ['EN_VALIDATION'],
  EN_VALIDATION: ['ACTIVE', 'BROUILLON'],
  ACTIVE: ['RESILIEE'],
  A_RENOUVELER: ['RESILIEE'],
  EXPIREE: [],
  RESILIEE: [],
}

/** Libellé du bouton qui mène à chaque statut. */
export const ACTIONS_STATUT: Partial<Record<StatutConvention, string>> = {
  BROUILLON: 'Renvoyer en brouillon',
  EN_VALIDATION: 'Soumettre à validation',
  ACTIVE: 'Enregistrer la signature (passer à Active)',
  RESILIEE: 'Résilier la convention',
}

export function transitionAutorisee(de: StatutConvention, vers: StatutConvention): boolean {
  return TRANSITIONS[de].includes(vers)
}
