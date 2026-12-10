/**
 * Suivi d'une convention (M4) :
 * (2) statut de chaque engagement, « En retard » si l'échéance est dépassée (RG-10) ;
 * (3) ajout d'un engagement en moins de 2 minutes : trois champs, un bouton ;
 * activités réalisées (US-14) : type, date, nombre de bénéficiaires.
 */
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useLocation } from 'react-router'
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
  StatutEngagement as StatutEngagementType,
  SuiviConvention as Suivi,
  TypeActivite,
  Utilisateur,
} from '../../api/types'
import { LIBELLES_STATUT_ENGAGEMENT, LIBELLES_TYPE_ACTIVITE } from '../../composants/libelles'
import { Cercle, Coche, Triangle } from '../../composants/Icones'
import { aujourdhui, dateFr } from '../../outils/dates'
import { useSession } from '../../session/useSession'

/** Temps laissé pour annuler un « réalisé » coché par erreur, avant l'envoi à l'API. */
const DELAI_ANNULATION = 8000

/** Groupes de l'écran, dans l'ordre d'urgence. */
const GROUPES: { statut: StatutEngagementType; titre: string }[] = [
  { statut: 'EN_RETARD', titre: 'En retard' },
  { statut: 'A_REALISER', titre: 'À réaliser' },
  { statut: 'REALISE', titre: 'Réalisés' },
]

/** Statut d'un engagement : une forme et un mot. */
function StatutEngagement({ statut }: { statut: StatutEngagementType }) {
  return (
    <span className={`statut-engagement statut-${statut.toLowerCase()}`}>
      {statut === 'EN_RETARD' ? <Triangle /> : statut === 'REALISE' ? <Coche /> : <Cercle />}
      {LIBELLES_STATUT_ENGAGEMENT[statut]}
    </span>
  )
}

export function SuiviConvention({ id }: { id: number }) {
  const { utilisateur } = useSession()
  const [suivi, setSuivi] = useState<Suivi | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [ajout, setAjout] = useState(false)
  const [activitesOuvertes, setActivitesOuvertes] = useState(false)
  const [saisieActivite, setSaisieActivite] = useState(false)
  const [filtre, setFiltre] = useState('')
  // Retour à la liste avec sa recherche et son filtre.
  const liste = { pathname: '/engagements', search: useLocation().search }
  // « Réalisé » coché mais pas encore envoyé : on peut l'annuler pendant DELAI_ANNULATION.
  const [enAttente, setEnAttente] = useState<Engagement | null>(null)
  const envoi = useRef<{ minuteur: number; envoyer: () => void } | null>(null)

  // En quittant la page, un « réalisé » encore annulable est envoyé tout de suite.
  useEffect(
    () => () => {
      if (envoi.current) {
        window.clearTimeout(envoi.current.minuteur)
        envoi.current.envoyer()
      }
    },
    [],
  )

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
        <Link to={liste}>← Mes conventions</Link>
      </section>
    )
  }
  if (!suivi) return <p className="chargement">Chargement des engagements…</p>
  const { convention: c, engagements, activites } = suivi

  function remplacer(e: Engagement) {
    setSuivi((s) => s && { ...s, engagements: s.engagements.map((x) => (x.id === e.id ? e : x)) })
  }

  /** Envoie tout de suite le « réalisé » en attente, s'il y en a un. */
  function envoyerEnAttente() {
    if (!envoi.current) return
    window.clearTimeout(envoi.current.minuteur)
    envoi.current.envoyer()
  }

  /**
   * Coche « réalisé » : l'écran change tout de suite, mais l'envoi à l'API attend
   * DELAI_ANNULATION, le temps de pouvoir annuler une erreur de doigt.
   */
  function realiser(e: Engagement) {
    if (!utilisateur) return
    envoyerEnAttente()
    remplacer({ ...e, statut: 'REALISE' })
    setEnAttente(e)
    setMessage(`Engagement « ${e.description} » marqué réalisé.`)
    const u = utilisateur
    const envoyer = () => {
      envoi.current = null
      setEnAttente((x) => (x?.id === e.id ? null : x))
      marquerRealise(c.id, e.id, u)
        .then(remplacer)
        .catch((err: unknown) => {
          remplacer(e)
          setMessage(err instanceof Error ? err.message : 'La mise à jour a échoué.')
        })
    }
    envoi.current = { minuteur: window.setTimeout(envoyer, DELAI_ANNULATION), envoyer }
  }

  /** Annule le « réalisé » en attente : rien n'a été envoyé, l'engagement revient tel quel. */
  function annulerRealise() {
    if (!envoi.current || !enAttente) return
    window.clearTimeout(envoi.current.minuteur)
    envoi.current = null
    remplacer(enAttente)
    setMessage(`Annulé : « ${enAttente.description} » n'est pas marqué réalisé.`)
    setEnAttente(null)
  }

  const recherche = filtre.trim().toLowerCase()
  const visibles = engagements.filter(
    (e) => !recherche || `${e.partieConcernee} ${e.description}`.toLowerCase().includes(recherche),
  )

  return (
    <section className="page-engagements">
      <div className="tete-engagements">
        <nav className="fil-ariane" aria-label="Fil d'Ariane">
          <Link to={liste}>← Mes conventions</Link>
          <span aria-hidden="true">›</span>
          <span>{c.reference}</span>
        </nav>
        <h1>Engagements</h1>
        <p className="discret">{c.intitule}</p>
      </div>

      <div className="colonne-engagements">
        {message && (
          <div className="message-succes" role="status">
            <Coche />
            <span className="texte-message">{message}</span>
            {enAttente && (
              <button type="button" className="bouton-tertiaire" onClick={annulerRealise}>
                Annuler
              </button>
            )}
          </div>
        )}

        {engagements.length > 0 && (
          <input
            type="search"
            aria-label="Rechercher un engagement"
            placeholder="Rechercher un engagement : partie, description…"
            value={filtre}
            onChange={(e) => setFiltre(e.target.value)}
          />
        )}

        {engagements.length > 0 && visibles.length === 0 && (
          <p className="discret">
            Aucun engagement ne correspond à « {filtre} ».{' '}
            <button type="button" className="lien bouton-lien" onClick={() => setFiltre('')}>
              Effacer la recherche
            </button>
          </p>
        )}

        {engagements.length === 0 ? (
          <div className="etat-vide">
            <p className="titre-vide">Aucun engagement enregistré</p>
            <p>Ajoutez ceux que prévoit la convention : partie, description et échéance.</p>
          </div>
        ) : (
          GROUPES.map(({ statut, titre }) => {
            const liste = visibles.filter((e) => e.statut === statut)
            if (liste.length === 0) return null
            return (
              <section key={statut} className="groupe-engagements" aria-label={titre}>
                <h2>
                  {titre} · {liste.length}
                </h2>
                <ul className="tuiles">
                  {liste.map((e) => (
                    <li
                      key={e.id}
                      className={`engagement${statut === 'REALISE' ? ' realise' : ''}`}
                    >
                      {e.statut === 'REALISE' ? (
                        <span className="case-cochee" aria-hidden="true">
                          <Coche taille={22} />
                        </span>
                      ) : (
                        <button
                          type="button"
                          className="case-ronde"
                          aria-label={`Marquer réalisé : ${e.description}`}
                          onClick={() => realiser(e)}
                        >
                          <Coche taille={22} />
                        </button>
                      )}
                      <span className="corps">
                        <strong>
                          {e.partieConcernee} : {e.description}
                        </strong>
                        <span className="meta">échéance {dateFr(e.echeance)}</span>
                        <StatutEngagement statut={e.statut} />
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            )
          })
        )}
      </div>

      <div className="colonne-actions">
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
            className="bouton-secondaire bouton-large"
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
          className="bouton-tertiaire bouton-large"
          aria-expanded={activitesOuvertes}
          onClick={() => setActivitesOuvertes((o) => !o)}
        >
          Activités réalisées ({activites.length}) {activitesOuvertes ? '▾' : '▸'}
        </button>
        {activitesOuvertes && <ListeActivites activites={activites} />}
      </div>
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
      <label htmlFor="engagement-partie">Partie qui s'engage</label>
      <select id="engagement-partie" value={partie} onChange={(e) => setPartie(e.target.value)}>
        {parties.map((p) => (
          <option key={p}>{p}</option>
        ))}
      </select>
      <label htmlFor="engagement-description">Description</label>
      <input
        id="engagement-description"
        value={description}
        placeholder="Ex. : accueillir 2 doctorants"
        onChange={(e) => setDescription(e.target.value)}
      />
      <label htmlFor="engagement-echeance">Échéance</label>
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
      <button type="button" className="bouton-tertiaire bouton-large" onClick={onAnnuler}>
        Annuler
      </button>
    </form>
  )
}

const TYPES_ACTIVITE = Object.keys(LIBELLES_TYPE_ACTIVITE) as TypeActivite[]

/** Liste des activités déjà réalisées (US-14), la plus récente d'abord. */
function ListeActivites({ activites }: { activites: Activite[] }) {
  if (activites.length === 0) return <p className="discret">Aucune activité enregistrée.</p>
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
      <label htmlFor="activite-type">Type</label>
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
      <label htmlFor="activite-date">Date de réalisation</label>
      <input
        id="activite-date"
        type="date"
        max={jour}
        value={date}
        onChange={(e) => setDate(e.target.value)}
      />
      <label htmlFor="activite-description">
        Description <span className="facultatif">(facultatif)</span>
      </label>
      <input
        id="activite-description"
        value={description}
        placeholder="Ex. : stage de terrain"
        onChange={(e) => setDescription(e.target.value)}
      />
      <label htmlFor="activite-beneficiaires">Nombre de bénéficiaires</label>
      <input
        id="activite-beneficiaires"
        type="number"
        min={0}
        inputMode="numeric"
        value={beneficiaires}
        onChange={(e) => setBeneficiaires(e.target.value)}
      />
      <small className="aide-champ">Un nombre seulement : on n'enregistre jamais de noms.</small>
      {erreur && (
        <p className="message-erreur" role="alert">
          {erreur}
        </p>
      )}
      <button type="submit" className="bouton bouton-large" disabled={envoiEnCours}>
        Enregistrer l'activité
      </button>
      <button type="button" className="bouton-tertiaire bouton-large" onClick={onAnnuler}>
        Annuler
      </button>
    </form>
  )
}
