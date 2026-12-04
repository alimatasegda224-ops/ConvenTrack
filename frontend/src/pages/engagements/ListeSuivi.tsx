/** « Mes conventions » (M4, repère 1) : un responsable de suivi ne voit que les siennes (RG-09). */
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { listerSuivi } from '../../api/client'
import type { ConventionSuivie } from '../../api/types'
import { dateFr } from '../../outils/dates'
import { useSession } from '../../session/useSession'

export function ListeSuivi() {
  const { utilisateur } = useSession()
  const [liste, setListe] = useState<ConventionSuivie[] | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)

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
  if (!liste) return <p>Chargement…</p>
  const enRetard = liste.reduce((n, s) => n + s.nbEnRetard, 0)

  return (
    <section className="page-mobile">
      <h1>Engagements</h1>
      <p className="discret">
        {utilisateur?.profil === 'RESPONSABLE_SUIVI' ? 'Mes conventions' : 'Conventions suivies'} en
        cours
      </p>
      {enRetard > 0 && (
        <p className="message-retard" role="status">
          {enRetard === 1 ? '1 engagement en retard' : `${enRetard} engagements en retard`}
        </p>
      )}
      {liste.length === 0 ? (
        <p>Aucune convention en cours sous votre suivi.</p>
      ) : (
        <ul className="tuiles">
          {liste.map(({ convention: c, nbEngagements, nbEnRetard }) => (
            <li key={c.id}>
              <Link to={`/engagements/${c.id}`} className="tuile">
                <strong>{c.reference}</strong>
                <span>{c.intitule}</span>
                <span className="discret">
                  {nbEngagements} engagement{nbEngagements > 1 ? 's' : ''} · fin le{' '}
                  {dateFr(c.dateFin)}
                </span>
                {nbEnRetard > 0 && (
                  <span className="pastille-statut statut-en_retard">{nbEnRetard} en retard</span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
