import { NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { MENUS, peutOuvrir } from '../session/droits'
import { useSession } from '../session/useSession'

/**
 * Cadre des pages protégées : seuls les menus du profil connecté sont affichés (US-01).
 * Une page hors du profil, ouverte par son adresse, est refusée (critère d'US-10).
 */
export function Gabarit() {
  const { utilisateur, deconnecter } = useSession()
  const { pathname } = useLocation()
  const naviguer = useNavigate()
  if (!utilisateur) return null // cas impossible : RouteProtegee entoure ce gabarit

  async function seDeconnecter() {
    await deconnecter()
    naviguer('/connexion', { replace: true })
  }

  return (
    <div className="gabarit">
      <header className="entete">
        <strong>ConvenTrack</strong>
        <nav aria-label="Menu principal">
          {MENUS[utilisateur.profil].map((m) => (
            <NavLink key={m.chemin} to={m.chemin}>
              {m.libelle}
            </NavLink>
          ))}
        </nav>
        <span className="utilisateur">
          {utilisateur.prenom}
          <button type="button" onClick={seDeconnecter}>
            Se déconnecter
          </button>
        </span>
      </header>
      <main className="contenu">
        {peutOuvrir(utilisateur.profil, pathname) ? (
          <Outlet />
        ) : (
          <section role="alert">
            <h1>Accès refusé</h1>
            <p>Votre profil ne permet pas d'ouvrir cette page.</p>
          </section>
        )}
      </main>
    </div>
  )
}
