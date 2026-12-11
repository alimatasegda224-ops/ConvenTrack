import { createContext } from 'react'
import type { Utilisateur } from '../api/types'

export interface ValeurSession {
  utilisateur: Utilisateur | null
  /** Vrai quand l'API a répondu 401 en cours de navigation : la connexion l'explique. */
  sessionExpiree: boolean
  connecter: (identifiant: string, motDePasse: string) => Promise<Utilisateur>
  deconnecter: () => Promise<void>
}

export const ContexteSession = createContext<ValeurSession | null>(null)
