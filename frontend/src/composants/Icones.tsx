/**
 * Icônes de la charte (maquettes validées du 06/12/2026), dessinées en SVG avec currentColor.
 * Décoratives (aria-hidden) sauf le cadenas, qui porte le nom « Confidentielle ».
 * Aucune n'a de <title> : le texte des lignes qui les contiennent reste inchangé.
 */
import type { StatutConvention } from '../api/types'

interface Props {
  taille?: number
}

const base = (taille: number) => ({
  width: taille,
  height: taille,
  viewBox: '0 0 20 20',
  className: 'icone',
  'aria-hidden': true as const,
  focusable: 'false' as const,
})

/** Logo : trois lignes de registre sur un carré latérite. */
export function Logo({ taille = 26 }: Props) {
  return (
    <svg width={taille} height={taille} viewBox="0 0 32 32" aria-hidden="true" className="icone">
      <rect width="32" height="32" rx="7" fill="#1e40af" />
      <path d="M9 11h14M9 16h14M9 21h9" stroke="#f1f5f9" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  )
}

/** Cadenas des conventions confidentielles : seule icône lue par les lecteurs d'écran. */
export function Cadenas({ taille = 14 }: Props) {
  return (
    <svg
      width={taille}
      height={taille}
      viewBox="0 0 20 20"
      role="img"
      aria-label="Confidentielle"
      className="icone"
    >
      <rect
        x="4"
        y="9"
        width="12"
        height="8.5"
        rx="1.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <path d="M7 9V6.5a3 3 0 0 1 6 0V9" fill="none" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  )
}

/** Triangle plein : l'urgence (à renouveler, en retard). */
export function Triangle({ taille = 13 }: Props) {
  return (
    <svg {...base(taille)}>
      <path d="M10 2.5l8 14.5H2z" fill="currentColor" />
    </svg>
  )
}

/** Forme associée à chaque statut de convention ; le mot l'accompagne toujours. */
export function IconeStatut({ statut, taille = 13 }: Props & { statut: StatutConvention }) {
  const p = base(taille)
  switch (statut) {
    case 'ACTIVE':
      return (
        <svg {...p}>
          <circle cx="10" cy="10" r="7.5" fill="currentColor" />
          <path
            d="M6.5 10.2l2.3 2.3 4.7-4.8"
            stroke="var(--encre)"
            strokeWidth="2"
            fill="none"
            strokeLinecap="round"
          />
        </svg>
      )
    case 'A_RENOUVELER':
      return <Triangle taille={taille} />
    case 'EN_VALIDATION':
      return (
        <svg {...p}>
          <circle cx="10" cy="10" r="7" fill="none" stroke="currentColor" strokeWidth="1.8" />
          <path
            d="M10 6v4l2.5 2"
            stroke="currentColor"
            strokeWidth="1.8"
            fill="none"
            strokeLinecap="round"
          />
        </svg>
      )
    case 'BROUILLON':
      return (
        <svg {...p}>
          <circle
            cx="10"
            cy="10"
            r="7"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeDasharray="3 2.4"
          />
        </svg>
      )
    case 'EXPIREE':
      return (
        <svg {...p}>
          <rect
            x="3.5"
            y="3.5"
            width="13"
            height="13"
            rx="2"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
          />
          <path d="M7 10h6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      )
    case 'RESILIEE':
      return (
        <svg {...p}>
          <circle cx="10" cy="10" r="7" fill="none" stroke="currentColor" strokeWidth="1.8" />
          <path d="M5 15L15 5" stroke="currentColor" strokeWidth="1.8" />
        </svg>
      )
  }
}

/** Cercle vide : à réaliser. */
export function Cercle({ taille = 13 }: Props) {
  return (
    <svg {...base(taille)}>
      <circle cx="10" cy="10" r="7" fill="none" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  )
}

/** Coche seule (réalisé, case cochée, version de référence). */
export function Coche({ taille = 14 }: Props) {
  return (
    <svg {...base(taille)}>
      <path
        d="M4.5 10.5l3.5 3.5 7.5-8"
        stroke="currentColor"
        strokeWidth="2.2"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/** Triangle d'avertissement au trait (erreurs, alertes). */
export function Alerte({ taille = 18 }: Props) {
  return (
    <svg {...base(taille)}>
      <path
        d="M10 2 1 18h18L10 2Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path d="M10 8v4.5M10 15h.01" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  )
}

/** Étincelle : ce qui vient de l'IA. */
export function Etincelle({ taille = 18 }: Props) {
  return (
    <svg {...base(taille)}>
      <path
        d="M10 2l1.8 5.2L17 9l-5.2 1.8L10 16l-1.8-5.2L3 9l5.2-1.8z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/** Feuille de PDF. */
export function Pdf({ taille = 18 }: Props) {
  return (
    <svg {...base(taille)}>
      <path
        d="M5 2h7l4 4v12H5z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path d="M12 2v4h4" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path d="M7.5 13h5M7.5 10h5" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  )
}

/** Rouage animé : envoi en cours. */
export function Rouage({ taille = 16 }: Props) {
  return (
    <svg width={taille} height={taille} viewBox="0 0 24 24" aria-hidden="true" className="rouage">
      <circle
        cx="12"
        cy="12"
        r="9"
        fill="none"
        stroke="currentColor"
        strokeOpacity="0.35"
        strokeWidth="3"
      />
      <path
        d="M21 12a9 9 0 0 0-9-9"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  )
}
