import { useContext } from 'react'
import { ContexteSession, type ValeurSession } from './contexte'

/** Accès à l'utilisateur connecté depuis n'importe quel écran. */
export function useSession(): ValeurSession {
  const valeur = useContext(ContexteSession)
  if (!valeur) throw new Error('useSession doit être utilisé dans <FournisseurSession>')
  return valeur
}
