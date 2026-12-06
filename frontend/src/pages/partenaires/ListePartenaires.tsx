/**
 * Liste des partenaires (US-03) : recherche sur le nom, le sigle et la ville, filtre par pays.
 * Seul le gestionnaire peut en créer (contrat d'API, L2 partie 4.1).
 */
import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { listerPartenaires, rechercherPartenaires } from '../../api/client'
import type { Partenaire } from '../../api/types'
import { peutCreerConvention } from '../../session/droits'
import { useSession } from '../../session/useSession'

export function ListePartenaires() {
  const { utilisateur } = useSession()
  const [saisie, setSaisie] = useState('')
  const [filtres, setFiltres] = useState<{ q?: string; pays?: string }>({})
  const [partenaires, setPartenaires] = useState<Partenaire[]>([])
  const [pays, setPays] = useState<string[]>([])
  const [erreur, setErreur] = useState<string | null>(null)

  useEffect(() => {
    listerPartenaires()
      .then((ps) => setPays([...new Set(ps.map((p) => p.pays))].sort()))
      .catch(() => setPays([]))
  }, [])

  useEffect(() => {
    rechercherPartenaires(filtres)
      .then((ps) => {
        setPartenaires(ps)
        setErreur(null)
      })
      .catch((e: Error) => setErreur(e.message))
  }, [filtres])

  function rechercher(e: FormEvent) {
    e.preventDefault()
    setFiltres((f) => ({ ...f, q: saisie }))
  }

  const gestionnaire = utilisateur ? peutCreerConvention(utilisateur.profil) : false

  return (
    <section>
      <div className="titre-page">
        <div>
          <h1>Partenaires</h1>
          <p className="discret">Universités, entreprises et organismes liés à l'Institut.</p>
        </div>
        {gestionnaire && (
          <Link to="/partenaires/nouveau" className="bouton">
            + Nouveau partenaire
          </Link>
        )}
      </div>

      <form className="filtres" onSubmit={rechercher} role="search">
        <input
          type="search"
          className="recherche"
          placeholder="Rechercher : nom, sigle, ville…"
          aria-label="Recherche"
          value={saisie}
          onChange={(e) => setSaisie(e.target.value)}
        />
        <select
          aria-label="Pays"
          value={filtres.pays ?? ''}
          onChange={(e) => setFiltres((f) => ({ ...f, pays: e.target.value || undefined }))}
        >
          <option value="">Pays : tous</option>
          {pays.map((p) => (
            <option key={p}>{p}</option>
          ))}
        </select>
        <button type="submit" className="bouton-secondaire">
          Rechercher
        </button>
      </form>

      <p className="barre-resultats">
        {partenaires.length} partenaire{partenaires.length > 1 ? 's' : ''}
      </p>
      {erreur && (
        <p className="message-erreur" role="alert">
          {erreur}
        </p>
      )}

      <div className="tableau-defilant">
        <table>
          <caption className="visuellement-cache">Liste des partenaires</caption>
          <thead>
            <tr>
              <th scope="col">Nom</th>
              <th scope="col">Sigle</th>
              <th scope="col">Type</th>
              <th scope="col">Pays</th>
              <th scope="col">Ville</th>
            </tr>
          </thead>
          <tbody>
            {partenaires.map((p) => (
              <tr key={p.id}>
                <td>
                  <Link to={`/partenaires/${p.id}`}>{p.nom}</Link>
                </td>
                <td>{p.sigle ?? '—'}</td>
                <td>{p.typeOrganisation}</td>
                <td>{p.pays}</td>
                <td>{p.ville ?? '—'}</td>
              </tr>
            ))}
            {partenaires.length === 0 && (
              <tr>
                <td colSpan={5} className="vide">
                  Aucun partenaire ne correspond à ces critères. Vérifiez l'orthographe ou retirez
                  le filtre de pays.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  )
}
