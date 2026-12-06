/**
 * Maquette M3 : échéances (US-08, US-15), écran d'accueil du gestionnaire.
 * (1) date de la dernière mise à jour des statuts et délai d'alerte (RG-05, H-05) ;
 * (2) onglets « À renouveler » et « Expirées » avec les jours restants (SEQ-1) ;
 * (3) accès direct à l'enregistrement d'un renouvellement (US-15).
 * Critère d'US-08 : une convention active qui finit le 31/01/2027 apparaît le 02/12/2026
 * dans « À renouveler » avec « 60 jours restants ».
 */
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { enregistrerRenouvellement, listerEcheances } from '../api/client'
import type { Convention, Echeances as ListeEcheances } from '../api/types'
import { ZoneDepotPdf } from '../composants/ZoneDepotPdf'
import { ajouterMois, aujourdhui, dateFr, joursEntre, moisEntre } from '../outils/dates'
import { useSession } from '../session/useSession'

type Onglet = 'aRenouveler' | 'expirees'

function joursRestants(n: number): string {
  if (n === 0) return "Se termine aujourd'hui"
  return n === 1 ? '1 jour restant' : `${n} jours restants`
}

function joursEcoules(n: number): string {
  return n === 1 ? 'depuis 1 jour' : `depuis ${n} jours`
}

/** « 2026-12-04T02:00 » → « 04/12/2026 à 02h00 ». */
function horodatage(iso: string): string {
  const [jour, heure = ''] = iso.split('T')
  return heure ? `${dateFr(jour)} à ${heure.slice(0, 5).replace(':', 'h')}` : dateFr(jour)
}

const partenaires = (c: Convention) => c.partenaires.map((p) => p.nom).join(', ')

export function Echeances() {
  const { utilisateur } = useSession()
  const [liste, setListe] = useState<ListeEcheances | null>(null)
  const [onglet, setOnglet] = useState<Onglet>('aRenouveler')
  const [aRenouveler, setARenouveler] = useState<Convention | null>(null)
  const [succes, setSucces] = useState<string | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)

  const charger = useCallback(() => {
    if (!utilisateur) return
    listerEcheances(utilisateur)
      .then((l) => {
        setListe(l)
        setErreur(null)
      })
      .catch((e: Error) => setErreur(e.message))
  }, [utilisateur])

  useEffect(charger, [charger])

  if (erreur) {
    return (
      <section>
        <h1>Échéances</h1>
        <p className="message-erreur" role="alert">
          {erreur}
        </p>
      </section>
    )
  }
  if (!liste) return <p>Chargement…</p>

  const jour = aujourdhui()
  const lignes = liste[onglet]

  function renouvele(c: Convention) {
    setARenouveler(null)
    setSucces(
      `Renouvellement enregistré : ${c.reference} est active jusqu'au ${dateFr(c.dateFin)}.`,
    )
    charger()
  }

  return (
    <section>
      <h1>Échéances</h1>
      <p className="discret">
        Statuts mis à jour le {horodatage(liste.derniereMiseAJour)} · délai d'alerte :{' '}
        {liste.delaiAlerteJours} jours (paramètre administrateur)
      </p>
      <p className="discret">
        Lors de l’exécution de la tâche quotidienne, des rappels par courriel sont envoyés aux
        responsables des conventions concernées, selon ce délai.
      </p>

      {succes && (
        <p className="message-succes" role="status">
          {succes}
        </p>
      )}

      <div className="onglets" role="tablist" aria-label="Échéances">
        {(
          [
            ['aRenouveler', 'À renouveler'],
            ['expirees', 'Expirées'],
          ] as const
        ).map(([cle, libelle]) => (
          <button
            key={cle}
            type="button"
            role="tab"
            id={`onglet-${cle}`}
            aria-selected={onglet === cle}
            aria-controls="panneau-echeances"
            className={onglet === cle ? 'onglet actif' : 'onglet'}
            onClick={() => {
              setOnglet(cle)
              setARenouveler(null)
            }}
          >
            {libelle} ({liste[cle].length})
          </button>
        ))}
      </div>

      <div id="panneau-echeances" role="tabpanel" aria-labelledby={`onglet-${onglet}`}>
        {lignes.length === 0 ? (
          <p>
            {onglet === 'aRenouveler'
              ? `Aucune convention ne se termine dans les ${liste.delaiAlerteJours} prochains jours.`
              : 'Aucune convention expirée.'}
          </p>
        ) : (
          <div className="tableau-defilant">
            <table>
              <thead>
                <tr>
                  <th>Référence</th>
                  <th>Intitulé</th>
                  <th>Partenaire</th>
                  <th>Fin</th>
                  <th>{onglet === 'aRenouveler' ? 'Jours restants' : 'Expirée'}</th>
                  <th>Tacite</th>
                  {onglet === 'aRenouveler' && <th>Action</th>}
                </tr>
              </thead>
              <tbody>
                {lignes.map((c) => {
                  const ecart = joursEntre(jour, c.dateFin)
                  return (
                    <tr key={c.id}>
                      <td>
                        <Link to={`/conventions/${c.id}`}>{c.reference}</Link>
                        {c.confidentielle && (
                          <span role="img" aria-label="Confidentielle" title="Confidentielle">
                            {' '}
                            🔒
                          </span>
                        )}
                      </td>
                      <td>{c.intitule}</td>
                      <td>{partenaires(c)}</td>
                      <td>{dateFr(c.dateFin)}</td>
                      <td>
                        {onglet === 'aRenouveler' ? joursRestants(ecart) : joursEcoules(-ecart)}
                      </td>
                      <td>{c.taciteReconduction ? 'oui' : 'non'}</td>
                      {onglet === 'aRenouveler' && (
                        <td>
                          <button
                            type="button"
                            className="bouton-secondaire"
                            aria-label={`Enregistrer un renouvellement (${c.reference})`}
                            onClick={() => {
                              setSucces(null)
                              setARenouveler(c)
                            }}
                          >
                            Enregistrer un renouvellement
                          </button>
                        </td>
                      )}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {aRenouveler && (
        <FormulaireRenouvellement
          key={aRenouveler.id}
          convention={aRenouveler}
          onAnnuler={() => setARenouveler(null)}
          onEnregistre={renouvele}
        />
      )}

      <p className="bandeau-info">
        <strong>Si tacite reconduction = oui</strong> : à la date de fin, la convention est
        prolongée automatiquement de sa durée initiale ; sinon elle passe en « Expirée » (RG-06).
      </p>
    </section>
  )
}

interface PropsRenouvellement {
  convention: Convention
  onAnnuler: () => void
  onEnregistre: (c: Convention) => void
}

/** Renouvellement (US-15) : nouvelle date de fin, proposée à fin + durée initiale, et PDF signé. */
function FormulaireRenouvellement({ convention: c, onAnnuler, onEnregistre }: PropsRenouvellement) {
  const duree = c.dureeMois ?? moisEntre(c.dateEffet, c.dateFin)
  const [dateFin, setDateFin] = useState(ajouterMois(c.dateFin, duree))
  const [pdf, setPdf] = useState<File | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [envoiEnCours, setEnvoiEnCours] = useState(false)

  async function soumettre(e: FormEvent) {
    e.preventDefault()
    if (!dateFin || dateFin <= c.dateFin) {
      setMessage(`La nouvelle date de fin doit être postérieure au ${dateFr(c.dateFin)} (RG-07).`)
      return
    }
    if (!pdf) {
      setMessage('Joignez le PDF signé du renouvellement.')
      return
    }
    setMessage(null)
    setEnvoiEnCours(true)
    try {
      onEnregistre(await enregistrerRenouvellement(c.id, dateFin, pdf))
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "L'enregistrement a échoué.")
      setEnvoiEnCours(false)
    }
  }

  return (
    <form className="formulaire-simple encart" onSubmit={soumettre} noValidate>
      <h2>Renouvellement de {c.reference}</h2>
      <p>
        {c.intitule} · fin actuelle le {dateFr(c.dateFin)} · durée initiale {duree} mois
      </p>
      <div className="ligne-champ">
        <label htmlFor="nouvelle-date-fin">Nouvelle date de fin *</label>
        <input
          id="nouvelle-date-fin"
          type="date"
          value={dateFin}
          min={c.dateFin}
          onChange={(e) => setDateFin(e.target.value)}
        />
      </div>
      <ZoneDepotPdf
        fichier={pdf}
        onChange={setPdf}
        libelle="Déposer le PDF signé du renouvellement ici ou"
      />
      {message && (
        <p className="message-erreur" role="alert">
          {message}
        </p>
      )}
      <div className="actions">
        <button type="button" className="bouton-secondaire" onClick={onAnnuler}>
          Annuler
        </button>
        <button type="submit" className="bouton" disabled={envoiEnCours}>
          {envoiEnCours ? 'Enregistrement…' : 'Enregistrer le renouvellement'}
        </button>
      </div>
    </form>
  )
}
