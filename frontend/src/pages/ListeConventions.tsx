/**
 * Maquette M1 : liste des conventions (US-06, US-11, US-13).
 * (1) recherche plein texte et filtres statut, type, pays ; (2) export CSV de la liste filtrée ;
 * (3) cadenas sur les conventions confidentielles ; (4) création, statuts en couleur,
 * 20 lignes par page (ENF-03).
 * Critère d'US-06 : type = Stage et pays = Burkina Faso affichent les 4 conventions attendues,
 * et un clic sur la référence ouvre la fiche.
 */
import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import {
  CONVENTIONS_PAR_PAGE,
  exporterConventions,
  listerConventions,
  listerPartenaires,
  type FiltresConventions,
} from '../api/client'
import type { Convention, StatutConvention } from '../api/types'
import { BadgeStatut } from '../composants/BadgeStatut'
import { LIBELLES_STATUT } from '../composants/libelles'
import { TYPES_CONVENTION } from '../donnees/fictives'
import { peutCreerConvention } from '../session/droits'
import { useSession } from '../session/useSession'

const STATUTS = Object.keys(LIBELLES_STATUT) as StatutConvention[]

/** 2027-01-14 → 14/01/2027 */
function dateFr(iso: string): string {
  const [a, m, j] = iso.split('-')
  return `${j}/${m}/${a}`
}

export function ListeConventions() {
  const { utilisateur } = useSession()
  const [saisie, setSaisie] = useState('')
  const [filtres, setFiltres] = useState<FiltresConventions>({ page: 1 })
  const [conventions, setConventions] = useState<Convention[]>([])
  const [total, setTotal] = useState(0)
  const [pays, setPays] = useState<string[]>([])
  const [erreur, setErreur] = useState<string | null>(null)

  useEffect(() => {
    listerPartenaires()
      .then((ps) => setPays([...new Set(ps.map((p) => p.pays))].sort()))
      .catch(() => setPays([]))
  }, [])

  useEffect(() => {
    if (!utilisateur) return
    listerConventions(filtres, utilisateur)
      .then((resultat) => {
        setConventions(resultat.elements)
        setTotal(resultat.total)
        setErreur(null)
      })
      .catch((e: Error) => setErreur(e.message))
  }, [filtres, utilisateur])

  if (!utilisateur) return null
  const gestionnaire = peutCreerConvention(utilisateur.profil)
  const nbPages = Math.max(1, Math.ceil(total / CONVENTIONS_PAR_PAGE))
  const page = filtres.page ?? 1

  /** Un changement de filtre revient toujours à la page 1. */
  function filtrer(changement: Partial<FiltresConventions>) {
    setFiltres((f) => ({ ...f, ...changement, page: 1 }))
  }

  function rechercher(e: FormEvent) {
    e.preventDefault()
    filtrer({ q: saisie })
  }

  async function exporter() {
    if (!utilisateur) return
    try {
      const fichier = await exporterConventions({ ...filtres, page: undefined }, utilisateur)
      const lien = document.createElement('a')
      lien.href = URL.createObjectURL(fichier)
      lien.download = 'conventions.csv'
      lien.click()
      URL.revokeObjectURL(lien.href)
    } catch {
      setErreur("L'export a échoué. Réessayez.")
    }
  }

  return (
    <section>
      <div className="titre-page">
        <h1>Conventions</h1>
        {gestionnaire && (
          <Link to="/conventions/nouvelle" className="bouton">
            + Nouvelle convention
          </Link>
        )}
      </div>

      <form className="filtres" onSubmit={rechercher} role="search">
        <input
          type="search"
          className="recherche"
          placeholder="Rechercher : référence, intitulé, partenaire…"
          aria-label="Recherche"
          value={saisie}
          onChange={(e) => setSaisie(e.target.value)}
        />
        <select
          aria-label="Statut"
          value={filtres.statut ?? ''}
          onChange={(e) => filtrer({ statut: (e.target.value || undefined) as StatutConvention })}
        >
          <option value="">Statut</option>
          {STATUTS.map((s) => (
            <option key={s} value={s}>
              {LIBELLES_STATUT[s]}
            </option>
          ))}
        </select>
        <select
          aria-label="Type"
          value={filtres.type ?? ''}
          onChange={(e) => filtrer({ type: e.target.value || undefined })}
        >
          <option value="">Type</option>
          {TYPES_CONVENTION.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
        <select
          aria-label="Pays"
          value={filtres.pays ?? ''}
          onChange={(e) => filtrer({ pays: e.target.value || undefined })}
        >
          <option value="">Pays</option>
          {pays.map((p) => (
            <option key={p}>{p}</option>
          ))}
        </select>
        <button type="submit" className="bouton-secondaire">
          Rechercher
        </button>
      </form>

      <div className="barre-resultats">
        <span>
          {total} convention{total > 1 ? 's' : ''} trouvée{total > 1 ? 's' : ''}
        </span>
        {gestionnaire && (
          <button type="button" className="bouton-secondaire" onClick={exporter}>
            Exporter (CSV)
          </button>
        )}
      </div>

      {erreur && (
        <p className="message-erreur" role="alert">
          {erreur}
        </p>
      )}

      <div className="tableau-defilant">
        <table>
          <thead>
            <tr>
              <th>Référence</th>
              <th>Intitulé</th>
              <th>Partenaire(s)</th>
              <th>Type</th>
              <th>Statut</th>
              <th>Fin</th>
              <th aria-label="Confidentielle" />
            </tr>
          </thead>
          <tbody>
            {conventions.map((c) => (
              <tr key={c.id}>
                <td>
                  <Link to={`/conventions/${c.id}`}>{c.reference}</Link>
                </td>
                <td>{c.intitule}</td>
                <td>{c.partenaires.map((p) => p.nom).join(', ')}</td>
                <td>{c.type}</td>
                <td>
                  <BadgeStatut statut={c.statut} />
                </td>
                <td>{dateFr(c.dateFin)}</td>
                <td>
                  {c.confidentielle && (
                    <span role="img" aria-label="Confidentielle" title="Confidentielle">
                      🔒
                    </span>
                  )}
                </td>
              </tr>
            ))}
            {conventions.length === 0 && (
              <tr>
                <td colSpan={7} className="vide">
                  Aucune convention ne correspond à ces critères.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <nav className="pagination" aria-label="Pagination">
        <button
          type="button"
          aria-label="Page précédente"
          disabled={page <= 1}
          onClick={() => setFiltres((f) => ({ ...f, page: page - 1 }))}
        >
          ◀
        </button>
        {Array.from({ length: nbPages }, (_, i) => i + 1).map((n) => (
          <button
            type="button"
            key={n}
            aria-current={n === page ? 'page' : undefined}
            onClick={() => setFiltres((f) => ({ ...f, page: n }))}
          >
            {n}
          </button>
        ))}
        <button
          type="button"
          aria-label="Page suivante"
          disabled={page >= nbPages}
          onClick={() => setFiltres((f) => ({ ...f, page: page + 1 }))}
        >
          ▶
        </button>
        <span>· {CONVENTIONS_PAR_PAGE} par page</span>
      </nav>
    </section>
  )
}
