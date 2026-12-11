/** Contrôle d'un fichier avant envoi : PDF seulement (critère d'US-05), 10 Mo au plus (L2 partie 7). */
export const TAILLE_MAX_PDF = 10 * 1024 * 1024

export function erreurFichierPdf(fichier: File): string | null {
  const estPdf = fichier.type === 'application/pdf' || fichier.name.toLowerCase().endsWith('.pdf')
  if (!estPdf) return 'Seuls les fichiers PDF sont acceptés.'
  if (fichier.size > TAILLE_MAX_PDF) return 'Le fichier dépasse 10 Mo.'
  return null
}

/** 1 258 291 octets → « 1,2 Mo » */
export function tailleLisible(octets: number): string {
  if (octets < 1024 * 1024) return `${Math.max(1, Math.round(octets / 1024))} Ko`
  return `${(octets / 1024 / 1024).toFixed(1).replace('.', ',')} Mo`
}
