import { Navigate, Route, Routes } from 'react-router'
import { Gabarit } from './composants/Gabarit'
import { Administration } from './pages/Administration'
import { Connexion } from './pages/Connexion'
import { Echeances } from './pages/Echeances'
import { EngagementsMobile } from './pages/EngagementsMobile'
import { FicheConvention } from './pages/FicheConvention'
import { FichePartenaire } from './pages/FichePartenaire'
import { ListeConventions } from './pages/ListeConventions'
import { TableauDeBordDirection } from './pages/TableauDeBordDirection'

/** Routes de l'interface ; une page par maquette du L2 (partie 4.2). */
export default function App() {
  return (
    <Routes>
      <Route path="/connexion" element={<Connexion />} />
      <Route element={<Gabarit />}>
        <Route path="/" element={<Navigate to="/conventions" replace />} />
        <Route path="/conventions" element={<ListeConventions />} />
        <Route path="/conventions/:id" element={<FicheConvention />} />
        <Route path="/echeances" element={<Echeances />} />
        <Route path="/partenaires" element={<FichePartenaire />} />
        <Route path="/engagements" element={<EngagementsMobile />} />
        <Route path="/indicateurs" element={<TableauDeBordDirection />} />
        <Route path="/administration" element={<Administration />} />
      </Route>
    </Routes>
  )
}
