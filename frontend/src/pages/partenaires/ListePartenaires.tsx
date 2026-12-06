/**
 * Liste des partenaires (US-03) : recherche sur le nom, le sigle et la ville, filtre par pays.
 * Seul le gestionnaire peut en créer (contrat d'API, L2 partie 4.1).
 */
import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router'
import { listerPartenaires, rechercherPartenaires } from '../../api/client'
import type { Partenaire } from '../../api/types'
import { peutCreerConvention } from '../../session/droits'
import { useSession } from '../../session/useSession'

interface Props {
  /** Fiche ou formulaire de création, affiché dans le volet de droite. */
  children?: ReactNode
  /** Partenaire ouvert, surligné dans la liste. */
  choisiId?: number
}

/**
 * Vue partagée (maquette 08-Partenaires) : la liste à gauche, la fiche ou la création à droite.
 * Les adresses ne changent pas : /partenaires, /partenaires/{id} et /partenaires/nouveau
 * affichent toutes cette vue, avec un volet de droite différent.
 */
export function ListePartenaires({ children, choisiId }: Props) {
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
    <div className="vue-partagee">
      <section className="volet-liste" aria-labelledby="titre-partenaires">
        <div className="tete-volet">
          <div className="titre-page">
            <h1 id="titre-partenaires">Partenaires</h1>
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
              aria-label="Filtrer par pays"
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
        </div>

        <h2 className="groupe-titre">
          {partenaires.length} partenaire{partenaires.length > 1 ? 's' : ''}
        </h2>
        {erreur && (
          <p className="message-erreur" role="alert">
            {erreur}
          </p>
        )}

        {partenaires.length === 0 ? (
          <p className="vide-liste">
            Aucun partenaire ne correspond à ces critères. Vérifiez l'orthographe ou retirez le
            filtre de pays.
          </p>
        ) : (
          <ul className="lignes">
            {partenaires.map((p) => (
              <li key={p.id} className={`ligne-echeance${p.id === choisiId ? ' choisie' : ''}`}>
                <div className="corps">
                  <div className="titre-ligne">
                    <Link
                      to={`/partenaires/${p.id}`}
                      className="lien-ligne"
                      aria-current={p.id === choisiId ? 'page' : undefined}
                    >
                      {p.nom}
                    </Link>
                  </div>
                  <div className="meta">
                    {[p.sigle, p.typeOrganisation, p.ville].filter(Boolean).join(' · ')}
                  </div>
                </div>
                <div className="delai">{p.pays}</div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section
        className={`volet-detail${children ? ' choisi' : ''}`}
        aria-label="Détail du partenaire"
      >
        <div className="detail">
          {children ?? (
            <div className="etat-vide">
              <p className="titre-vide">Choisissez un partenaire dans la liste</p>
              <p>
                Sa fiche s'affiche ici : ses conventions, puis ses contacts.
                {gestionnaire && ' Vous pouvez aussi enregistrer un nouveau partenaire.'}
              </p>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
