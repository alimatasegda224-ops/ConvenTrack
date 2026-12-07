import { useState } from 'react'
import { appliquerTheme, lireTheme, memoriserTheme, type Theme } from './theme'

/** Bascule entre le thème clair (par défaut) et le thème sombre. */
export function BoutonTheme({ className = 'bouton-theme' }: { className?: string }) {
  const [theme, setTheme] = useState<Theme>(lireTheme)
  const sombre = theme === 'sombre'

  function basculer() {
    const suivant: Theme = sombre ? 'clair' : 'sombre'
    appliquerTheme(suivant)
    memoriserTheme(suivant)
    setTheme(suivant)
  }

  return (
    <button type="button" className={className} aria-pressed={sombre} onClick={basculer}>
      {sombre ? 'Thème clair' : 'Thème sombre'}
    </button>
  )
}
