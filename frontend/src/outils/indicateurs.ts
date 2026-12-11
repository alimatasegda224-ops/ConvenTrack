/**
 * Calcul des indicateurs (US-10) pour le mode fictif ; côté API, c'est le module indicateurs
 * qui fait ces comptages en SQL. Seuls des nombres sortent : aucune convention n'est détaillée,
 * les confidentielles comprises (ENF-02).
 */
import type { Comptage, Convention, Indicateurs, StatutConvention } from '../api/types'

const EN_VIGUEUR: StatutConvention[] = ['ACTIVE', 'A_RENOUVELER']

function compter(valeurs: string[]): Comptage[] {
  const total = new Map<string, number>()
  for (const v of valeurs) total.set(v, (total.get(v) ?? 0) + 1)
  return [...total]
    .map(([libelle, nombre]) => ({ libelle, nombre }))
    .sort((a, b) => b.nombre - a.nombre || a.libelle.localeCompare(b.libelle, 'fr'))
}

export function calculerIndicateurs(
  conventions: Convention[],
  nbPartenaires: number,
  jour: string,
): Indicateurs {
  const parStatut: Record<StatutConvention, number> = {
    BROUILLON: 0,
    EN_VALIDATION: 0,
    ACTIVE: 0,
    A_RENOUVELER: 0,
    EXPIREE: 0,
    RESILIEE: 0,
  }
  for (const c of conventions) parStatut[c.statut] += 1
  const enVigueur = conventions.filter((c) => EN_VIGUEUR.includes(c.statut))
  return {
    dateDonnees: jour,
    parStatut,
    parType: compter(enVigueur.map((c) => c.type)),
    parPays: compter(enVigueur.flatMap((c) => [...new Set(c.partenaires.map((p) => p.pays))])),
    nbPartenaires,
    nbConfidentielles: conventions.filter((c) => c.confidentielle).length,
  }
}
