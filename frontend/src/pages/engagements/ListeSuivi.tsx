/** « Mes conventions » (M4, repère 1) : un responsable de suivi ne voit que les siennes (RG-09). */
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { listerSuivi } from '../../api/client'
import type { ConventionSuivie } from '../../api/types'
import { Triangle } from '../../composants/Icones'
import { dateFr } from '../../outils/dates'
import { useSession } from '../../session/useSession'

export function ListeSuivi() {
  const { utilisateur } = useSession()
  const [liste, setListe] = useState<ConventionSuivie[] | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)
  // Recherche et filtre dans l'adresse (?q=…&retard=1) : ils restent au retour d'une convention.
  const [parametres, setParametres] = useSearchParams()
  const q = parametres.get('q') ?? ''
  const retardSeulement = parametres.get('retard') === '1'
  const recherche = parametres.toString() ? `?${parametres.toString()}` : ''

  function filtrer(cle: 'q' | 'retard', valeur: string) {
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

  useEffect(() => {
    if (!utilisateur) return
    listerSuivi(utilisateur)
      .then(setListe)
      .catch((e: Error) => setErreur(e.message))
  }, [utilisateur])

  if (erreur) {
    return (
      <p className="message-erreur" role="alert">
        {erreur}
      </p>
    )
  }
  if (!liste) return <p className="chargement">Chargement de vos conventions…</p>
  const enRetard = liste.reduce((n, s) => n + s.nbEnRetard, 0)
  const mots = q.trim().toLowerCase()
  const visibles = liste.filter(
    ({ convention: c, nbEnRetard }) =>
      (!retardSeulement || nbEnRetard > 0) &&
      (!mots ||
        [c.reference, c.intitule, ...c.partenaires.map((p) => p.nom)].some((v) =>
          v.toLowerCase().includes(mots),
        )),
  )

  return (
    <section className="pile">
      <h1>Engagements</h1>
      <p className="discret">
        {utilisateur?.profil === 'RESPONSABLE_SUIVI' ? 'Mes conventions' : 'Conventions suivies'} en
        cours
      </p>
      {enRetard > 0 && (
        <p className="alerte-retard" role="status">
          <Triangle taille={16} />
          <span>
            {enRetard === 1 ? '1 engagement en retard' : `${enRetard} engagements en retard`}
          </span>
        </p>
      )}
      {liste.length > 0 && (
        <div className="filtres" role="search">
          <input
            type="search"
            className="recherche"
            aria-label="Rechercher une convention suivie"
            placeholder="Rechercher : référence, intitulé, partenaire…"
            value={q}
            onChange={(e) => filtrer('q', e.target.value)}
          />
          <button
            type="button"
            className="onglet"
            aria-pressed={retardSeulement}
            onClick={() => filtrer('retard', retardSeulement ? '' : '1')}
          >
            <Triangle />
            En retard seulement
          </button>
          <span className="discret">
            {visibles.length} convention{visibles.length > 1 ? 's' : ''}
          </span>
        </div>
      )}
      {liste.length > 0 && visibles.length === 0 && (
        <div className="etat-vide">
          <p className="titre-vide">Aucune convention ne correspond</p>
          <p>Vérifiez l'orthographe, ou retirez le filtre « En retard seulement ».</p>
          <div className="actions">
            <button
              type="button"
              className="bouton-secondaire"
              onClick={() => setParametres({}, { replace: true })}
            >
              Effacer la recherche et le filtre
            </button>
          </div>
        </div>
      )}
      {liste.length === 0 ? (
        <div className="etat-vide">
          <p className="titre-vide">Aucune convention en cours sous votre suivi</p>
          <p>Elles apparaîtront ici dès que la DCEFC vous désignera comme responsable de suivi.</p>
        </div>
      ) : (
        <ul className="tuiles grille-tuiles">
          {visibles.map(({ convention: c, nbEngagements, nbEnRetard }) => (
            <li key={c.id}>
              <Link to={{ pathname: `/engagements/${c.id}`, search: recherche }} className="tuile">
                <span className="code">{c.reference}</span>
                <strong>{c.intitule}</strong>
                <span className="meta">
                  {nbEngagements} engagement{nbEngagements > 1 ? 's' : ''} · fin le{' '}
                  {dateFr(c.dateFin)}
                </span>
                {nbEnRetard > 0 && (
                  <span className="statut-engagement statut-en_retard">
                    <Triangle />
                    <span>{nbEnRetard} en retard</span>
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
