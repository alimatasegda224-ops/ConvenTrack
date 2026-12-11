/**
 * mettreAJourStatuts (SEQ-1, RG-05, RG-06) : copie, pour le mode fictif, de ce que fait
 * ServiceEcheances côté API à l'ouverture des échéances et chaque nuit par cron.
 * La règle de référence reste celle du backend : ce fichier sert à développer l'écran M3 sans lui.
 */
import type { Convention, Engagement } from '../api/types'
import { ajouterMois, joursEntre, moisEntre } from './dates'

/**
 * Pour chaque convention suivie (Active ou À renouveler) :
 * - fin passée avec tacite reconduction : prolongée de sa durée initiale (RG-06) ;
 * - fin passée sans tacite reconduction : Expirée ;
 * - fin dans le délai d'alerte ou moins : À renouveler (RG-05), sinon Active.
 * Les autres statuts (Brouillon, En validation, Expirée, Résiliée) ne bougent pas.
 */
export function mettreAJourStatuts(
  conventions: Convention[],
  jour: string,
  delaiAlerteJours: number,
): void {
  for (const c of conventions) {
    if (c.statut !== 'ACTIVE' && c.statut !== 'A_RENOUVELER') continue
    if (c.dateFin < jour) {
      if (!c.taciteReconduction) {
        c.statut = 'EXPIREE'
        continue
      }
      const duree = c.dureeMois ?? moisEntre(c.dateEffet, c.dateFin)
      while (c.dateFin < jour) c.dateFin = ajouterMois(c.dateFin, duree)
    }
    c.statut = joursEntre(jour, c.dateFin) <= delaiAlerteJours ? 'A_RENOUVELER' : 'ACTIVE'
  }
}

/** RG-10 : un engagement non réalisé dont l'échéance est passée est « En retard ». */
export function mettreAJourEngagements(engagements: Engagement[], jour: string): void {
  for (const e of engagements) {
    if (e.statut === 'REALISE') continue
    e.statut = e.echeance < jour ? 'EN_RETARD' : 'A_REALISER'
  }
}
