/** Fiche partenaire et ses conventions (US-16) ; seules les conventions visibles par le profil. */
import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { ErreurAppel, lirePartenaire } from '../../api/client'
import type { FichePartenaire } from '../../api/types'
import { BadgeStatut } from '../../composants/BadgeStatut'
import { dateFr } from '../../outils/dates'
import { useSession } from '../../session/useSession'

export function ConsultationPartenaire({ id }: { id: number }) {
  const { utilisateur } = useSession()
  const cree = Boolean((useLocation().state as { cree?: boolean } | null)?.cree)
  const [fiche, setFiche] = useState<FichePartenaire | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)

  useEffect(() => {
    if (!utilisateur) return
    lirePartenaire(id, utilisateur)
      .then(setFiche)
      .catch((e: Error) =>
        setErreur(
          e instanceof ErreurAppel && e.statut === 404 ? 'Partenaire introuvable.' : e.message,
        ),
      )
  }, [id, utilisateur])

  if (erreur) {
    return (
      <section>
        <h1>Fiche partenaire</h1>
        <p className="message-erreur" role="alert">
          {erreur}
        </p>
        <Link to="/partenaires">← Retour à la liste</Link>
      </section>
    )
  }
  if (!fiche) return <p>Chargement…</p>
  const { partenaire: p, conventions } = fiche

  return (
    <section>
      <Link to="/partenaires">← Partenaires</Link>
      <h1>Fiche partenaire</h1>
      {cree && (
        <p className="message-succes" role="status">
          Partenaire enregistré.
        </p>
      )}
      <h2>
        {p.nom}
        {p.sigle && ` (${p.sigle})`}
      </h2>

      <dl className="details">
        <dt>Type d'organisation</dt>
        <dd>{p.typeOrganisation}</dd>
        <dt>Pays</dt>
        <dd>{p.pays}</dd>
        <dt>Ville</dt>
        <dd>{p.ville || '—'}</dd>
        <dt>Site web</dt>
        <dd>{p.siteWeb || '—'}</dd>
        <dt>Contact(s)</dt>
        <dd className="texte-multiligne">{p.contacts || '—'}</dd>
      </dl>

      <h2>Conventions ({conventions.length})</h2>
      {conventions.length === 0 ? (
        <p>Aucune convention avec ce partenaire.</p>
      ) : (
        <div className="tableau-defilant">
          <table>
            <thead>
              <tr>
                <th>Référence</th>
                <th>Intitulé</th>
                <th>Type</th>
                <th>Statut</th>
                <th>Fin</th>
              </tr>
            </thead>
            <tbody>
              {conventions.map((c) => (
                <tr key={c.id}>
                  <td>
                    <Link to={`/conventions/${c.id}`}>{c.reference}</Link>
                  </td>
                  <td>{c.intitule}</td>
                  <td>{c.type}</td>
                  <td>
                    <BadgeStatut statut={c.statut} />
                  </td>
                  <td>{dateFr(c.dateFin)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
