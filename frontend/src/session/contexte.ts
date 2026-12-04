import { createContext } from 'react'
import type { Utilisateur } from '../api/types'

export interface ValeurSession {
  utilisateur: Utilisateur | null
  connecter: (identifiant: string, motDePasse: string) => Promise<Utilisateur>
  deconnecter: () => Promise<void>
}

export const ContexteSession = createContext<ValeurSession | null>(null)
