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
