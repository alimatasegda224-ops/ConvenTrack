/** Dates au format de l'API (AAAA-MM-JJ) et affichage français (JJ/MM/AAAA). */

/** 2027-01-15 → 15/01/2027 ; chaîne vide si pas de date. */
export function dateFr(iso?: string | null): string {
  if (!iso) return ''
  const [a, m, j] = iso.split('-')
  return `${j}/${m}/${a}`
}

/**
 * calculerDateFin (RG-02) : date d'effet + durée en mois, même jour du mois.
 * Critère d'US-04 : 15/01/2027 + 36 mois = 15/01/2030. Si le jour n'existe pas
 * (31 + 1 mois), on prend le dernier jour du mois.
 */
export function ajouterMois(iso: string, mois: number): string {
  const [a, m, j] = iso.split('-').map(Number)
  const total = m - 1 + mois
  const annee = a + Math.floor(total / 12)
  const moisFinal = (total % 12) + 1
  const dernierJour = new Date(Date.UTC(annee, moisFinal, 0)).getUTCDate()
  const jour = Math.min(j, dernierJour)
  return `${annee}-${String(moisFinal).padStart(2, '0')}-${String(jour).padStart(2, '0')}`
}

/** Date du jour au format AAAA-MM-JJ, dans le fuseau du poste (Ouagadougou : UTC). */
export function aujourdhui(): string {
  const d = new Date()
  const deux = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${deux(d.getMonth() + 1)}-${deux(d.getDate())}`
}

/** Nombre de jours de « debut » à « fin » (négatif si fin est passée). 02/12/2026 → 31/01/2027 = 60. */
export function joursEntre(debut: string, fin: string): number {
  const utc = (iso: string) => {
    const [a, m, j] = iso.split('-').map(Number)
    return Date.UTC(a, m - 1, j)
  }
  return Math.round((utc(fin) - utc(debut)) / 86_400_000)
}

/** Durée en mois d'une période : 15/01/2024 → 14/01/2027 = 36 mois (le lendemain de la fin compte). */
export function moisEntre(debut: string, fin: string): number {
  const [a1, m1, j1] = debut.split('-').map(Number)
  const [a2, m2, j2] = fin.split('-').map(Number)
  const lendemain = new Date(Date.UTC(a2, m2 - 1, j2 + 1))
  const mois =
    (lendemain.getUTCFullYear() - a1) * 12 +
    (lendemain.getUTCMonth() + 1 - m1) -
    (lendemain.getUTCDate() < j1 ? 1 : 0)
  return Math.max(1, mois)
}
