/**
 * Bloque les pages protégées : sans session, retour à la connexion (critère 2 d'US-01).
 */
import { Navigate, Outlet } from 'react-router'
import { useSession } from './useSession'

export function RouteProtegee() {
  const { utilisateur } = useSession()
  return utilisateur ? <Outlet /> : <Navigate to="/connexion" replace />
}
