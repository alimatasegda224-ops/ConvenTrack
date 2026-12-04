/**
 * Maquette M1 : liste des conventions (US-06, US-11, US-13).
 * Recherche, filtre par statut, 20 lignes par page (ENF-03), cadenas pour les confidentielles.
 */
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { listerConventions } from '../api/client'
import type { Convention, StatutConvention } from '../api/types'
import { BadgeStatut } from '../composants/BadgeStatut'
import { peutCreerConvention } from '../session/droits'
import { useSession } from '../session/useSession'

const STATUTS: StatutConvention[] = [
  'BROUILLON',
  'EN_VALIDATION',
  'ACTIVE',
  'A_RENOUVELER',
  'EXPIREE',
  'RESILIEE',
]

export function ListeConventions() {
  const { utilisateur } = useSession()
  const [q, setQ] = useState('')
  const [statut, setStatut] = useState<StatutConvention | ''>('')
  const [conventions, setConventions] = useState<Convention[]>([])
  const [total, setTotal] = useState(0)
  const [erreur, setErreur] = useState<string | null>(null)

  useEffect(() => {
    listerConventions({ q, statut: statut || undefined })
      .then((page) => {
        setConventions(page.elements)
        setTotal(page.total)
        setErreur(null)
      })
      .catch((e: Error) => setErreur(e.message))
  }, [q, statut])

  return (
    <section>
      <h1>Conventions</h1>
      <div className="filtres">
        <input
          type="search"
          placeholder="Référence ou intitulé"
          aria-label="Recherche"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <select
          aria-label="Statut"
          value={statut}
          onChange={(e) => setStatut(e.target.value as StatutConvention | '')}
        >
          <option value="">Tous les statuts</option>
          {STATUTS.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        {utilisateur && peutCreerConvention(utilisateur.profil) && (
          <Link to="/conventions/nouvelle" className="bouton">
            Nouvelle convention
          </Link>
        )}
      </div>
      {erreur && <p role="alert">{erreur}</p>}
      <p>{total} convention(s)</p>
      <table>
        <thead>
          <tr>
            <th>Référence</th>
            <th>Intitulé</th>
            <th>Partenaire(s)</th>
            <th>Fin</th>
            <th>Statut</th>
          </tr>
        </thead>
        <tbody>
          {conventions.map((c) => (
            <tr key={c.id}>
              <td>
                {c.confidentielle && <span title="Confidentielle">🔒 </span>}
                <Link to={`/conventions/${c.id}`}>{c.reference}</Link>
              </td>
              <td>{c.intitule}</td>
              <td>{c.partenaires.map((p) => p.nom).join(', ')}</td>
              <td>{c.dateFin}</td>
              <td>
                <BadgeStatut statut={c.statut} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}
