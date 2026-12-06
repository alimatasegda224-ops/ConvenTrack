/**
 * Liste des partenaires (US-03) : recherche sur le nom, le sigle et la ville, filtre par pays.
 * Seul le gestionnaire peut en créer (contrat d'API, L2 partie 4.1).
 */
import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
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
  const naviguer = useNavigate()
  // Les filtres vivent dans l'adresse (?q=…&pays=…) : ils restent en place quand on ouvre une
  // fiche, une convention, puis qu'on revient.
  const [parametres, setParametres] = useSearchParams()
  const q = parametres.get('q') ?? ''
  const paysFiltre = parametres.get('pays') ?? ''
  const recherche = parametres.toString() ? `?${parametres.toString()}` : ''
  const [saisie, setSaisie] = useState(q)
  const [partenaires, setPartenaires] = useState<Partenaire[]>([])
  const [pays, setPays] = useState<string[]>([])
  const [erreur, setErreur] = useState<string | null>(null)

  useEffect(() => {
    listerPartenaires()
      .then((ps) => setPays([...new Set(ps.map((p) => p.pays))].sort()))
      .catch(() => setPays([]))
  }, [])

  useEffect(() => {
    rechercherPartenaires({ q: q || undefined, pays: paysFiltre || undefined })
      .then((ps) => {
        setPartenaires(ps)
        setErreur(null)
      })
      .catch((e: Error) => setErreur(e.message))
  }, [q, paysFiltre])

  /** Change un filtre dans l'adresse, sans ajouter d'entrée à l'historique. */
  function filtrer(cle: 'q' | 'pays', valeur: string) {
    setParametres(
      (p) => {
        const suivants = new URLSearchParams(p)
        if (valeur) suivants.set(cle, valeur)
        else suivants.delete(cle)
        return suivants
      },
      { replace: true },
    )
  }

  function rechercher(e: FormEvent) {
    e.preventDefault()
    filtrer('q', saisie.trim())
  }

  const gestionnaire = utilisateur ? peutCreerConvention(utilisateur.profil) : false

  return (
    <div className="vue-partagee">
      <section className="volet-liste" aria-labelledby="titre-partenaires">
        <div className="tete-volet">
          <div className="titre-page">
            <h1 id="titre-partenaires">Partenaires</h1>
            {gestionnaire && (
              <Link to={{ pathname: '/partenaires/nouveau', search: recherche }} className="bouton">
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
              value={paysFiltre}
              onChange={(e) => filtrer('pays', e.target.value)}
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
              <li
                key={p.id}
                className={`ligne-echeance cliquable${p.id === choisiId ? ' choisie' : ''}`}
                onClick={(e) => {
                  if (!(e.target as HTMLElement).closest('a, button')) {
                    naviguer({ pathname: `/partenaires/${p.id}`, search: recherche })
                  }
                }}
              >
                <div className="corps">
                  <div className="titre-ligne">
                    <Link
                      to={{ pathname: `/partenaires/${p.id}`, search: recherche }}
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
