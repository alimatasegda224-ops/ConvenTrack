/**
 * Maquette M5 : tableau de bord de la Direction (US-10), écran de Mariam, en lecture seule.
 * (1) chiffres clés ; (2) répartition par statut, par type et par pays ;
 * (3) les conventions confidentielles sont comptées sans être détaillées (ENF-02).
 * Critère d'US-10 : aucun bouton de création ou de modification ; une modification tentée
 * par adresse directe est refusée (droits.ts et 403 de l'API).
 */
import { useEffect, useState } from 'react'
import { lireIndicateurs } from '../api/client'
import type { Comptage, Indicateurs, StatutConvention } from '../api/types'
import { Cadenas, IconeStatut } from '../composants/Icones'
import { LIBELLES_STATUT } from '../composants/libelles'
import { dateFr } from '../outils/dates'

const STATUTS = Object.keys(LIBELLES_STATUT) as StatutConvention[]

/** Barres horizontales ; le nombre est écrit en clair, la barre n'est qu'un repère visuel. */
function Barres({ titre, comptages }: { titre: string; comptages: Comptage[] }) {
  const max = Math.max(1, ...comptages.map((c) => c.nombre))
  return (
    <div className="bloc-indicateur">
      <h2>{titre}</h2>
      {comptages.length === 0 ? (
        <p className="discret">Aucune convention en vigueur.</p>
      ) : (
        <ul className="barres" aria-label={titre}>
          {comptages.map((c) => (
            <li key={c.libelle}>
              <span className="barre-libelle">{c.libelle}</span>
              <span className="barre-piste" aria-hidden="true">
                <span className="barre" style={{ width: `${(c.nombre / max) * 100}%` }} />
              </span>
              <span className="barre-nombre">{c.nombre}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export function TableauDeBordDirection() {
  const [ind, setInd] = useState<Indicateurs | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)

  useEffect(() => {
    lireIndicateurs()
      .then(setInd)
      .catch((e: Error) => setErreur(e.message))
  }, [])

  if (erreur) {
    return (
      <section className="pile">
        <h1>Indicateurs des partenariats</h1>
        <p className="message-erreur" role="alert">
          {erreur}
        </p>
      </section>
    )
  }
  if (!ind) return <p className="chargement">Chargement des indicateurs…</p>

  const enVigueur = ind.parStatut.ACTIVE + ind.parStatut.A_RENOUVELER
  const chiffres: [number, string][] = [
    [enVigueur, 'conventions en vigueur'],
    [ind.parStatut.ACTIVE, 'conventions actives'],
    [ind.parStatut.A_RENOUVELER, 'à renouveler'],
    [ind.nbPartenaires, 'partenaires'],
  ]
  const total = STATUTS.reduce((n, s) => n + ind.parStatut[s], 0)
  const maxStatut = Math.max(1, ...STATUTS.map((s) => ind.parStatut[s]))
  const maxPays = Math.max(1, ...ind.parPays.map((p) => p.nombre))

  return (
    <section>
      <h1>Indicateurs des partenariats</h1>
      <p className="discret">Lecture seule · données au {dateFr(ind.dateDonnees)}</p>

      <ul className="chiffres-cles" aria-label="Chiffres clés">
        {chiffres.map(([nombre, libelle], i) => (
          <li key={libelle} className={`chiffre-cle${i === 0 ? ' principal' : ''}`}>
            <strong>{nombre}</strong>
            <span>{libelle}</span>
          </li>
        ))}
      </ul>

      <div className="grille-indicateurs">
        <div className="carte bloc-indicateur">
          <h2>Par statut</h2>
          <table>
            <caption className="visuellement-cache">Conventions par statut</caption>
            <thead>
              <tr>
                <th scope="col">Statut</th>
                <th scope="col" className="colonne-barre">
                  <span className="visuellement-cache">Proportion</span>
                </th>
                <th scope="col" className="barre-nombre">
                  Conventions
                </th>
              </tr>
            </thead>
            <tbody>
              {STATUTS.map((s) => (
                <tr key={s}>
                  <td>
                    <span className="intitule-ligne">
                      <IconeStatut statut={s} />
                      {LIBELLES_STATUT[s]}
                    </span>
                  </td>
                  <td aria-hidden="true">
                    <span className="barre-piste">
                      <span
                        className={`barre${s === 'A_RENOUVELER' ? ' accent' : ''}`}
                        style={{ width: `${(ind.parStatut[s] / maxStatut) * 100}%` }}
                      />
                    </span>
                  </td>
                  <td className="barre-nombre">{ind.parStatut[s]}</td>
                </tr>
              ))}
              <tr className="ligne-total">
                <th scope="row">Total</th>
                <td aria-hidden="true" />
                <td className="barre-nombre">
                  <strong>{total}</strong>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="carte">
          <Barres titre="Conventions en vigueur par type" comptages={ind.parType} />
        </div>

        <div className="carte bloc-indicateur">
          <h2>Par pays</h2>
          {ind.parPays.length === 0 ? (
            <p className="discret">Aucune convention en vigueur.</p>
          ) : (
            <table>
              <caption className="visuellement-cache">Conventions en vigueur par pays</caption>
              <thead>
                <tr>
                  <th scope="col">Pays</th>
                  <th scope="col" className="colonne-barre">
                    <span className="visuellement-cache">Proportion</span>
                  </th>
                  <th scope="col" className="barre-nombre">
                    En vigueur
                  </th>
                </tr>
              </thead>
              <tbody>
                {ind.parPays.map((p) => (
                  <tr key={p.libelle}>
                    <td>{p.libelle}</td>
                    <td aria-hidden="true">
                      <span className="barre-piste">
                        <span
                          className="barre"
                          style={{ width: `${(p.nombre / maxPays) * 100}%` }}
                        />
                      </span>
                    </td>
                    <td className="barre-nombre">{p.nombre}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <div className="confidentielles">
        <Cadenas taille={18} />
        <p id="note-indicateurs">
          {`« En vigueur » : conventions actives ou à renouveler. Une convention signée avec des partenaires de plusieurs pays compte dans chacun d'eux. Conventions confidentielles : ${ind.nbConfidentielles}, comptées mais non détaillées (ENF-02).`}
        </p>
      </div>
    </section>
  )
}
