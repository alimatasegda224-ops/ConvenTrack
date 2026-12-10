/** Fiche partenaire et ses conventions (US-16) ; seules les conventions visibles par le profil. */
import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { ErreurAppel, lirePartenaire } from '../../api/client'
import type { FichePartenaire } from '../../api/types'
import { BadgeStatut } from '../../composants/BadgeStatut'
import { Cadenas, Coche } from '../../composants/Icones'
import { dateFr } from '../../outils/dates'
import { useSession } from '../../session/useSession'

export function ConsultationPartenaire({ id }: { id: number }) {
  const { utilisateur } = useSession()
  const { state, pathname, search } = useLocation()
  const cree = Boolean((state as { cree?: boolean } | null)?.cree)
  /** Retour vers la liste avec les mêmes filtres. */
  const liste = { pathname: '/partenaires', search }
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
      <section className="pile">
        <h1>Fiche partenaire</h1>
        <p className="message-erreur" role="alert">
          {erreur}
        </p>
        <Link to="/partenaires">← Retour à la liste</Link>
      </section>
    )
  }
  if (!fiche) return <p className="chargement">Chargement de la fiche…</p>
  const { partenaire: p, conventions } = fiche

  return (
    <section className="fiche">
      <nav className="fil-ariane" aria-label="Fil d'Ariane">
        <Link to={liste}>← Partenaires</Link>
        <span aria-hidden="true">›</span>
        <span>{p.sigle || p.nom}</span>
      </nav>
      <div className="entete-fiche">
        <div>
          <h1 className="surtitre-page">Fiche partenaire</h1>
          <h2>
            {p.nom}
            {p.sigle && ` (${p.sigle})`}
          </h2>
          <p className="partenaires-fiche">
            {p.typeOrganisation} · {[p.ville, p.pays].filter(Boolean).join(', ')}
          </p>
        </div>
      </div>
      {cree && (
        <p className="message-succes" role="status">
          <Coche />
          Partenaire enregistré.
        </p>
      )}

      <div className="pile">
        <div className="carte">
          <h2>Conventions ({conventions.length})</h2>
          {conventions.length === 0 ? (
            <p className="discret">Aucune convention avec ce partenaire.</p>
          ) : (
            <div className="tableau-defilant">
              <table>
                <caption className="visuellement-cache">Conventions du partenaire</caption>
                <thead>
                  <tr>
                    <th scope="col">Référence</th>
                    <th scope="col">Intitulé</th>
                    <th scope="col">Fin</th>
                    <th scope="col">Statut</th>
                  </tr>
                </thead>
                <tbody>
                  {conventions.map((c) => (
                    <tr key={c.id}>
                      <td>
                        <Link
                          to={`/conventions/${c.id}`}
                          state={{ retour: { chemin: pathname + search, libelle: p.nom } }}
                        >
                          {c.reference}
                        </Link>
                      </td>
                      <td>
                        <span className="intitule-ligne">
                          {c.confidentielle && <Cadenas />}
                          {c.intitule}
                        </span>
                        <span className="pays-ligne">{c.type}</span>
                      </td>
                      <td>{c.dateFin ? dateFr(c.dateFin) : 'Non fixée'}</td>
                      <td>
                        <BadgeStatut statut={c.statut} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="carte">
          <h2>Contacts</h2>
          <dl className="details">
            <div className="pleine-largeur">
              <dt>Contact(s)</dt>
              <dd className="texte-multiligne">{p.contacts || '—'}</dd>
            </div>
            <div>
              <dt>Type d'organisation</dt>
              <dd>{p.typeOrganisation}</dd>
            </div>
            <div>
              <dt>Pays</dt>
              <dd>{p.pays}</dd>
            </div>
            <div>
              <dt>Ville</dt>
              <dd>{p.ville || '—'}</dd>
            </div>
            <div className="pleine-largeur">
              <dt>Site web</dt>
              <dd>{p.siteWeb || '—'}</dd>
            </div>
          </dl>
        </div>
      </div>
    </section>
  )
}
