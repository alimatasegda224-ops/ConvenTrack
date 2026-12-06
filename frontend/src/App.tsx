import { Navigate, Route, Routes } from 'react-router'
import { Gabarit } from './composants/Gabarit'
import { Administration } from './pages/Administration'
import { Connexion } from './pages/Connexion'
import { Echeances } from './pages/Echeances'
import { EngagementsMobile } from './pages/EngagementsMobile'
import { FicheConvention } from './pages/FicheConvention'
import { FichePartenaire } from './pages/FichePartenaire'
import { ListeConventions } from './pages/ListeConventions'
import { ListePartenaires } from './pages/partenaires/ListePartenaires'
import { TableauDeBordDirection } from './pages/TableauDeBordDirection'
import { pageAccueil } from './session/droits'
import { RouteProtegee } from './session/RouteProtegee'
import { useSession } from './session/useSession'

/** « / » mène à l'accueil du profil connecté, ou à la connexion. */
function Accueil() {
  const { utilisateur } = useSession()
  return <Navigate to={utilisateur ? pageAccueil(utilisateur.profil) : '/connexion'} replace />
}

/** Routes de l'interface ; une page par maquette du L2 (partie 4.2). */
export default function App() {
  return (
    <Routes>
      <Route path="/connexion" element={<Connexion />} />
      <Route path="/" element={<Accueil />} />
      <Route element={<RouteProtegee />}>
        <Route element={<Gabarit />}>
          <Route path="/conventions" element={<ListeConventions />} />
          <Route
            path="/conventions/:id/modifier"
            element={<FicheConvention mode="modifier" />}
          />
          <Route path="/conventions/:id" element={<FicheConvention />} />
          <Route path="/echeances" element={<Echeances />} />
          <Route path="/partenaires" element={<ListePartenaires />} />
          <Route path="/partenaires/:id" element={<FichePartenaire />} />
          <Route path="/engagements" element={<EngagementsMobile />} />
          <Route path="/engagements/:id" element={<EngagementsMobile />} />
          <Route path="/indicateurs" element={<TableauDeBordDirection />} />
          <Route path="/administration" element={<Administration />} />
        </Route>
      </Route>
      <Route path="*" element={<Accueil />} />
    </Routes>
  )
}
