import { NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { LIBELLES_PROFIL, MENUS, peutOuvrir } from '../session/droits'
import { useSession } from '../session/useSession'
import { BoutonTheme } from './BoutonTheme'
import { Logo } from './Icones'

/**
 * Cadre des pages protégées (maquette CadreHaut validée le 06/12/2026) : barre de menu encre en
 * haut ; sur téléphone, les menus passent dans une barre d'onglets en bas.
 * Seuls les menus du profil connecté sont affichés (US-01) ; une page hors du profil,
 * ouverte par son adresse, est refusée (critère d'US-10).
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

  const initiales = `${utilisateur.prenom[0] ?? ''}${utilisateur.nom[0] ?? ''}`.toUpperCase()

  return (
    <div className="gabarit">
      <header className="entete">
        <span className="marque">
          <Logo />
          <span className="nom-marque">ConvenTrack</span>
        </span>
        <nav className="menu" aria-label="Menu principal">
          {MENUS[utilisateur.profil].map((m) => (
            <NavLink key={m.chemin} to={m.chemin}>
              {m.libelle}
            </NavLink>
          ))}
        </nav>
        <div className="utilisateur">
          <span className="nom-profil">
            {utilisateur.prenom} {utilisateur.nom} · {LIBELLES_PROFIL[utilisateur.profil]}
          </span>
          <span className="initiales" aria-hidden="true">
            {initiales}
          </span>
          <BoutonTheme />
          <button type="button" onClick={seDeconnecter}>
            Se déconnecter
          </button>
        </div>
      </header>
      <main className="contenu">
        {peutOuvrir(utilisateur.profil, pathname) ? (
          <Outlet />
        ) : (
          <section role="alert" className="acces-refuse">
            <h1>Accès refusé</h1>
            <p>Votre profil ne permet pas d'ouvrir cette page. Utilisez les menus ci-dessus.</p>
          </section>
        )}
      </main>
    </div>
  )
}
