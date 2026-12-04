import { NavLink, Outlet } from 'react-router'

/** Cadre commun : menu de navigation et zone de contenu. Les menus par profil viendront avec US-01. */
export function Gabarit() {
  return (
    <div className="gabarit">
      <header className="entete">
        <strong>ConvenTrack</strong>
        <nav>
          <NavLink to="/conventions">Conventions</NavLink>
          <NavLink to="/echeances">Échéances</NavLink>
          <NavLink to="/partenaires">Partenaires</NavLink>
          <NavLink to="/engagements">Engagements</NavLink>
          <NavLink to="/indicateurs">Indicateurs</NavLink>
          <NavLink to="/administration">Administration</NavLink>
        </nav>
      </header>
      <main className="contenu">
        <Outlet />
      </main>
    </div>
  )
}
