/**
 * Maquette M1 : liste des conventions (US-06, US-11, US-13).
 * (1) recherche plein texte et filtres statut, type, pays ; (2) export CSV de la liste filtrée ;
 * (3) cadenas sur les conventions confidentielles ; (4) création, statuts en forme + mot,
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
import { Cadenas, IconeStatut, Triangle } from '../composants/Icones'
import { LIBELLES_STATUT } from '../composants/libelles'
import { TYPES_CONVENTION } from '../api/catalogues'
import { aujourdhui, dateFr, joursEntre } from '../outils/dates'
import { peutCreerConvention, peutExporterConventions } from '../session/droits'
import { useSession } from '../session/useSession'

const STATUTS = Object.keys(LIBELLES_STATUT) as StatutConvention[]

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

  const filtre = Boolean(filtres.q || filtres.statut || filtres.type || filtres.pays)
  const jour = aujourdhui()

  function effacer() {
    setSaisie('')
    setFiltres({ page: 1 })
  }

  return (
    <section>
      <div className="titre-page">
        <div>
          <h1>Conventions</h1>
          <p className="discret">
            Triées par date de fin ; cliquez sur une référence pour ouvrir la fiche.
          </p>
        </div>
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
          aria-label="Type"
          value={filtres.type ?? ''}
          onChange={(e) => filtrer({ type: e.target.value || undefined })}
        >
          <option value="">Type : tous</option>
          {TYPES_CONVENTION.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
        <select
          aria-label="Pays"
          value={filtres.pays ?? ''}
          onChange={(e) => filtrer({ pays: e.target.value || undefined })}
        >
          <option value="">Pays : tous</option>
          {pays.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
        <button type="submit" className="bouton-secondaire">
          Rechercher
        </button>
      </form>

      <div className="onglets" role="group" aria-label="Filtrer par statut">
        {[undefined, ...STATUTS].map((s) => (
          <button
            key={s ?? 'toutes'}
            type="button"
            className="onglet"
            aria-pressed={filtres.statut === s}
            onClick={() => filtrer({ statut: s })}
          >
            {s && <IconeStatut statut={s} />}
            {s ? LIBELLES_STATUT[s] : 'Toutes'}
          </button>
        ))}
      </div>

      <div className="barre-resultats">
        <span>
          {total} convention{total > 1 ? 's' : ''} trouvée{total > 1 ? 's' : ''}
        </span>
        {peutExporterConventions(utilisateur.profil) && (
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

      {conventions.length === 0 && !erreur ? (
        <div className="etat-vide">
          <p className="titre-vide">
            {filtre ? 'Aucune convention ne correspond à ces critères' : 'Aucune convention'}
          </p>
          <p>
            {filtre
              ? "Vérifiez l'orthographe, ou cherchez par référence (ex. CONV-2024-031)."
              : gestionnaire
                ? 'Créez la première à partir de son PDF signé.'
                : 'Aucune convention ne vous est encore visible.'}
          </p>
          <div className="actions">
            {filtre ? (
              <button type="button" className="bouton-secondaire" onClick={effacer}>
                Effacer la recherche et les filtres
              </button>
            ) : (
              gestionnaire && (
                <Link to="/conventions/nouvelle" className="bouton-secondaire">
                  Nouvelle convention
                </Link>
              )
            )}
          </div>
        </div>
      ) : (
        <div className="tableau-defilant">
          <table>
            <caption className="visuellement-cache">Liste des conventions</caption>
            <thead>
              <tr>
                <th scope="col">Référence</th>
                <th scope="col">Intitulé</th>
                <th scope="col">Partenaire(s)</th>
                <th scope="col">Type</th>
                <th scope="col">Fin</th>
                <th scope="col">Statut</th>
              </tr>
            </thead>
            <tbody>
              {conventions.map((c) => {
                const eteinte = c.statut === 'EXPIREE' || c.statut === 'RESILIEE'
                const urgent =
                  c.statut === 'A_RENOUVELER' && !!c.dateFin && joursEntre(jour, c.dateFin) < 30
                const premier = c.partenaires[0]
                return (
                  <tr key={c.id}>
                    <td>
                      <Link to={`/conventions/${c.id}`}>{c.reference}</Link>
                    </td>
                    <td className={eteinte ? 'eteinte' : undefined}>
                      <span className="intitule-ligne">
                        {c.confidentielle && <Cadenas />}
                        {c.intitule}
                      </span>
                    </td>
                    <td>
                      {premier?.nom ?? '—'}
                      {c.partenaires.length > 1 && (
                        <span className="compteur">+{c.partenaires.length - 1}</span>
                      )}
                      {premier && <span className="pays-ligne">{premier.pays}</span>}
                    </td>
                    <td>{c.type}</td>
                    <td className={urgent ? 'urgent' : eteinte ? 'eteinte' : undefined}>
                      {urgent && <Triangle taille={11} />}{' '}
                      {c.dateFin ? dateFr(c.dateFin) : 'Non fixée'}
                    </td>
                    <td>
                      <BadgeStatut statut={c.statut} />
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      <nav className="pagination" aria-label="Pagination">
        <button
          type="button"
          aria-label="Page précédente"
          disabled={page <= 1}
          onClick={() => setFiltres((f) => ({ ...f, page: page - 1 }))}
        >
          ‹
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
          ›
        </button>
        <span>· {CONVENTIONS_PAR_PAGE} par page</span>
      </nav>
    </section>
  )
}
