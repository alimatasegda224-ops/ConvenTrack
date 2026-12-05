/**
 * Suivi d'une convention (M4) :
 * (2) statut de chaque engagement, « En retard » si l'échéance est dépassée (RG-10) ;
 * (3) ajout d'un engagement en moins de 2 minutes : trois champs, un bouton ;
 * activités réalisées (US-14) : type, date, nombre de bénéficiaires.
 */
import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import {
  ajouterActivite,
  ajouterEngagement,
  ErreurAppel,
  lireSuivi,
  marquerRealise,
} from '../../api/client'
import type {
  Activite,
  Engagement,
  SuiviConvention as Suivi,
  TypeActivite,
  Utilisateur,
} from '../../api/types'
import { LIBELLES_STATUT_ENGAGEMENT, LIBELLES_TYPE_ACTIVITE } from '../../composants/libelles'
import { aujourdhui, dateFr } from '../../outils/dates'
import { useSession } from '../../session/useSession'

export function SuiviConvention({ id }: { id: number }) {
  const { utilisateur } = useSession()
  const [suivi, setSuivi] = useState<Suivi | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [ajout, setAjout] = useState(false)
  const [activitesOuvertes, setActivitesOuvertes] = useState(false)
  const [saisieActivite, setSaisieActivite] = useState(false)

  useEffect(() => {
    if (!utilisateur) return
    lireSuivi(id, utilisateur)
      .then(setSuivi)
      .catch((e: Error) =>
        setErreur(
          e instanceof ErreurAppel && e.statut === 404 ? 'Convention introuvable.' : e.message,
        ),
      )
  }, [id, utilisateur])

  if (!utilisateur) return null
  if (erreur) {
    return (
      <section className="page-mobile">
        <h1>Engagements</h1>
        <p className="message-erreur" role="alert">
          {erreur}
        </p>
        <Link to="/engagements">← Mes conventions</Link>
      </section>
    )
  }
  if (!suivi) return <p>Chargement…</p>
  const { convention: c, engagements, activites } = suivi

  function remplacer(e: Engagement) {
    setSuivi((s) => s && { ...s, engagements: s.engagements.map((x) => (x.id === e.id ? e : x)) })
  }

  async function realiser(e: Engagement) {
    if (!utilisateur) return
    try {
      remplacer(await marquerRealise(c.id, e.id, utilisateur))
      setMessage(`Engagement « ${e.description} » marqué réalisé.`)
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'La mise à jour a échoué.')
    }
  }

  return (
    <section className="page-mobile">
      <p className="fil-ariane">
        <Link to="/engagements">Mes conventions</Link> ▸ {c.reference}
      </p>
      <h1>Engagements</h1>
      <p className="discret">{c.intitule}</p>

      {message && (
        <p className="message-succes" role="status">
          {message}
        </p>
      )}

      {engagements.length === 0 ? (
        <p>Aucun engagement enregistré.</p>
      ) : (
        <ul className="tuiles">
          {engagements.map((e) => (
            <li key={e.id} className="tuile">
              <strong>
                {e.partieConcernee} : {e.description}
              </strong>
              <span>échéance {dateFr(e.echeance)}</span>
              <span className={`pastille-statut statut-${e.statut.toLowerCase()}`}>
                {LIBELLES_STATUT_ENGAGEMENT[e.statut]}
              </span>
              {e.statut !== 'REALISE' && (
                <button
                  type="button"
                  className="bouton-secondaire"
                  aria-label={`Marquer réalisé : ${e.description}`}
                  onClick={() => void realiser(e)}
                >
                  Marquer réalisé
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {ajout ? (
        <FormulaireEngagement
          parties={['2iE', ...c.partenaires.map((p) => p.nom)]}
          conventionId={c.id}
          utilisateur={utilisateur}
          onAnnuler={() => setAjout(false)}
          onAjoute={(e) => {
            setSuivi(
              (s) =>
                s && {
                  ...s,
                  engagements: [...s.engagements, e].sort((a, b) =>
                    a.echeance.localeCompare(b.echeance),
                  ),
                },
            )
            setAjout(false)
            setMessage('Engagement ajouté.')
          }}
        />
      ) : (
        <button
          type="button"
          className="bouton bouton-large"
          onClick={() => {
            setMessage(null)
            setAjout(true)
          }}
        >
          + Ajouter un engagement
        </button>
      )}

      {saisieActivite ? (
        <FormulaireActivite
          conventionId={c.id}
          utilisateur={utilisateur}
          onAnnuler={() => setSaisieActivite(false)}
          onAjoutee={(a) => {
            setSuivi((s) => s && { ...s, activites: [a, ...s.activites] })
            setSaisieActivite(false)
            setActivitesOuvertes(true)
            setMessage('Activité enregistrée.')
          }}
        />
      ) : (
        <button
          type="button"
          className="bouton bouton-large"
          onClick={() => {
            setMessage(null)
            setSaisieActivite(true)
          }}
        >
          + Enregistrer une activité réalisée
        </button>
      )}

      <button
        type="button"
        className="bouton-secondaire bouton-large"
        aria-expanded={activitesOuvertes}
        onClick={() => setActivitesOuvertes((o) => !o)}
      >
        Activités réalisées ({activites.length}) {activitesOuvertes ? '▾' : '▸'}
      </button>
      {activitesOuvertes && <ListeActivites activites={activites} />}
    </section>
  )
}

interface PropsEngagement {
  parties: string[]
  conventionId: number
  utilisateur: Utilisateur
  onAnnuler: () => void
  onAjoute: (e: Engagement) => void
}

/** Ajout d'un engagement (US-12) : partie, description, échéance ; tous obligatoires. */
function FormulaireEngagement({
  parties,
  conventionId,
  utilisateur,
  onAnnuler,
  onAjoute,
}: PropsEngagement) {
  const [partie, setPartie] = useState(parties[0])
  const [description, setDescription] = useState('')
  const [echeance, setEcheance] = useState('')
  const [erreur, setErreur] = useState<string | null>(null)
  const [envoiEnCours, setEnvoiEnCours] = useState(false)

  async function soumettre(ev: FormEvent) {
    ev.preventDefault()
    if (!description.trim() || !echeance) {
      setErreur("La description et l'échéance sont obligatoires.")
      return
    }
    setEnvoiEnCours(true)
    try {
      onAjoute(
        await ajouterEngagement(
          conventionId,
          { partieConcernee: partie, description: description.trim(), echeance },
          utilisateur,
        ),
      )
    } catch (err) {
      setErreur(err instanceof Error ? err.message : "L'ajout a échoué.")
      setEnvoiEnCours(false)
    }
  }

  return (
    <form className="formulaire-mobile" onSubmit={soumettre} noValidate>
      <h2>Nouvel engagement</h2>
      <label htmlFor="engagement-partie">Partie qui s'engage *</label>
      <select id="engagement-partie" value={partie} onChange={(e) => setPartie(e.target.value)}>
        {parties.map((p) => (
          <option key={p}>{p}</option>
        ))}
      </select>
      <label htmlFor="engagement-description">Description *</label>
      <input
        id="engagement-description"
        value={description}
        placeholder="Ex. : accueillir 2 doctorants"
        onChange={(e) => setDescription(e.target.value)}
      />
      <label htmlFor="engagement-echeance">Échéance *</label>
      <input
        id="engagement-echeance"
        type="date"
        value={echeance}
        onChange={(e) => setEcheance(e.target.value)}
      />
      {erreur && (
        <p className="message-erreur" role="alert">
          {erreur}
        </p>
      )}
      <button type="submit" className="bouton bouton-large" disabled={envoiEnCours}>
        Ajouter
      </button>
      <button type="button" className="bouton-secondaire bouton-large" onClick={onAnnuler}>
        Annuler
      </button>
    </form>
  )
}

const TYPES_ACTIVITE = Object.keys(LIBELLES_TYPE_ACTIVITE) as TypeActivite[]

/** Liste des activités déjà réalisées (US-14), la plus récente d'abord. */
function ListeActivites({ activites }: { activites: Activite[] }) {
  if (activites.length === 0) return <p>Aucune activité enregistrée.</p>
  return (
    <ul className="tuiles">
      {activites.map((a) => (
        <li key={a.id} className="tuile">
          <strong>
            {LIBELLES_TYPE_ACTIVITE[a.type]}
            {a.description && ` : ${a.description}`}
          </strong>
          <span>
            le {dateFr(a.dateActivite)} · {a.nbBeneficiaires} bénéficiaire
            {a.nbBeneficiaires > 1 ? 's' : ''}
          </span>
        </li>
      ))}
    </ul>
  )
}

interface PropsActivite {
  conventionId: number
  utilisateur: Utilisateur
  onAnnuler: () => void
  onAjoutee: (a: Activite) => void
}

/**
 * Enregistrement d'une activité réalisée (US-14) : elle a déjà eu lieu, donc sa date ne peut pas
 * être dans le futur ; un nombre de bénéficiaires, jamais de noms.
 */
function FormulaireActivite({ conventionId, utilisateur, onAnnuler, onAjoutee }: PropsActivite) {
  const jour = aujourdhui()
  const [type, setType] = useState<TypeActivite>('MOBILITE')
  const [date, setDate] = useState(jour)
  const [description, setDescription] = useState('')
  const [beneficiaires, setBeneficiaires] = useState('')
  const [erreur, setErreur] = useState<string | null>(null)
  const [envoiEnCours, setEnvoiEnCours] = useState(false)

  async function soumettre(ev: FormEvent) {
    ev.preventDefault()
    const nombre = Number(beneficiaires)
    if (!date || beneficiaires.trim() === '' || !Number.isInteger(nombre) || nombre < 0) {
      setErreur(
        'La date est obligatoire et le nombre de bénéficiaires doit être un entier positif.',
      )
      return
    }
    if (date > jour) {
      setErreur('Une activité réalisée ne peut pas avoir une date future.')
      return
    }
    setEnvoiEnCours(true)
    try {
      onAjoutee(
        await ajouterActivite(
          conventionId,
          {
            type,
            dateActivite: date,
            description: description.trim() || undefined,
            nbBeneficiaires: nombre,
          },
          utilisateur,
        ),
      )
    } catch (err) {
      setErreur(err instanceof Error ? err.message : "L'enregistrement a échoué.")
      setEnvoiEnCours(false)
    }
  }

  return (
    <form className="formulaire-mobile" onSubmit={soumettre} noValidate>
      <h2>Enregistrer une activité réalisée</h2>
      <label htmlFor="activite-type">Type *</label>
      <select
        id="activite-type"
        value={type}
        onChange={(e) => setType(e.target.value as TypeActivite)}
      >
        {TYPES_ACTIVITE.map((t) => (
          <option key={t} value={t}>
            {LIBELLES_TYPE_ACTIVITE[t]}
          </option>
        ))}
      </select>
      <label htmlFor="activite-date">Date de réalisation *</label>
      <input
        id="activite-date"
        type="date"
        max={jour}
        value={date}
        onChange={(e) => setDate(e.target.value)}
      />
      <label htmlFor="activite-description">Description</label>
      <input
        id="activite-description"
        value={description}
        placeholder="Ex. : stage de terrain"
        onChange={(e) => setDescription(e.target.value)}
      />
      <label htmlFor="activite-beneficiaires">Nombre de bénéficiaires *</label>
      <input
        id="activite-beneficiaires"
        type="number"
        min={0}
        inputMode="numeric"
        value={beneficiaires}
        onChange={(e) => setBeneficiaires(e.target.value)}
      />
      {erreur && (
        <p className="message-erreur" role="alert">
          {erreur}
        </p>
      )}
      <button type="submit" className="bouton bouton-large" disabled={envoiEnCours}>
        Enregistrer l'activité
      </button>
      <button type="button" className="bouton-secondaire bouton-large" onClick={onAnnuler}>
        Annuler
      </button>
    </form>
  )
}
