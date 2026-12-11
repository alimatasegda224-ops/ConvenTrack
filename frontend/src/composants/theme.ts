/**
 * Thème d'affichage : clair (par défaut) ou sombre.
 * Le choix est mémorisé dans le navigateur (préférence d'affichage, aucune donnée métier).
 */
export type Theme = 'clair' | 'sombre'
const CLE = 'conventrack-theme'

export function lireTheme(): Theme {
  try {
    return localStorage.getItem(CLE) === 'sombre' ? 'sombre' : 'clair'
  } catch {
    return 'clair'
  }
}

export function appliquerTheme(theme: Theme): void {
  if (theme === 'sombre') document.documentElement.dataset.theme = 'sombre'
  else delete document.documentElement.dataset.theme
}

export function memoriserTheme(theme: Theme): void {
  try {
    localStorage.setItem(CLE, theme)
  } catch {
    // navigation privée : le choix vaut pour cette page seulement
  }
}

/** À appeler une fois au démarrage (main.tsx), avant le premier rendu, pour éviter un flash. */
export function appliquerThemeMemorise(): void {
  appliquerTheme(lireTheme())
}
