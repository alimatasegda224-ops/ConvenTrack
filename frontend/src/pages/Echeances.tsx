/**
 * Échéances (US-08, US-15), écran d'accueil du gestionnaire ; maquette validée 02-Echeances.
 * Vue partagée : la liste à gauche, le détail à droite.
 * (1) date de la dernière mise à jour des statuts et délai d'alerte (RG-05, H-05) ;
 * (2) onglets « À renouveler » et « Expirées », frise des 90 prochains jours, liste groupée
 *     par tranches de 30 jours avec les jours restants (SEQ-1) ;
 * (3) renouvellement dans le détail (US-15).
 * Critère d'US-08 : une convention active qui finit le 31/01/2027 apparaît le 02/12/2026
 * dans « À renouveler » avec « 60 jours restants ».
 */
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useLocation } from 'react-router'
import { enregistrerRenouvellement, listerEcheances, listerResponsables } from '../api/client'
import type { Convention, Echeances as ListeEcheances, Utilisateur } from '../api/types'
import { Cadenas, Coche, Triangle } from '../composants/Icones'
import { ZoneDepotPdf } from '../composants/ZoneDepotPdf'
import { ajouterMois, aujourdhui, dateFr, joursEntre, moisEntre } from '../outils/dates'
import { useSession } from '../session/useSession'

type Onglet = 'aRenouveler' | 'expirees'

/** Écart minimal entre deux losanges de la frise (px) : ils ne se touchent jamais. */
const ECART_LOSANGES = 22

/** Seuil d'urgence : moins de 30 jours, marqué par ▲ et le gras. */
const URGENT = 30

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
const pays = (c: Convention) => [...new Set(c.partenaires.map((p) => p.pays))].join(', ')

/** Tranches de 30 jours ; au-delà de 90 jours (délai d'alerte allongé), une dernière tranche. */
function tranches(lignes: Convention[], jour: string) {
  const ecart = (c: Convention) => joursEntre(jour, c.dateFin)
  return [
    { titre: 'Moins de 30 jours', lignes: lignes.filter((c) => ecart(c) < 30) },
    { titre: '30 à 60 jours', lignes: lignes.filter((c) => ecart(c) >= 30 && ecart(c) < 60) },
    { titre: '60 à 90 jours', lignes: lignes.filter((c) => ecart(c) >= 60 && ecart(c) < 90) },
    { titre: 'Plus de 90 jours', lignes: lignes.filter((c) => ecart(c) >= 90) },
  ].filter((t) => t.lignes.length > 0)
}

export function Echeances() {
  const { utilisateur } = useSession()
  const demandee = (useLocation().state as { selection?: number } | null)?.selection
  const [liste, setListe] = useState<ListeEcheances | null>(null)
  const [responsables, setResponsables] = useState<Utilisateur[]>([])
  const [onglet, setOnglet] = useState<Onglet>('aRenouveler')
  const [choisieId, setChoisieId] = useState<number | null>(demandee ?? null)
  const [focus, setFocus] = useState(demandee !== undefined)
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
  useEffect(() => {
    listerResponsables()
      .then(setResponsables)
      .catch(() => setResponsables([]))
  }, [])

  if (erreur) {
    return (
      <section className="pile">
        <h1>Échéances</h1>
        <p className="message-erreur" role="alert">
          {erreur}
        </p>
      </section>
    )
  }
  if (!liste) return <p className="chargement">Chargement des échéances…</p>

  const jour = aujourdhui()
  const lignes = liste[onglet]
  const choisie = lignes.find((c) => c.id === choisieId) ?? lignes[0]
  const expirees = onglet === 'expirees'

  function choisir(c: Convention, avecFocus: boolean) {
    setSucces(null)
    setChoisieId(c.id)
    setFocus(avecFocus)
    // Écran étroit : le détail est sous la liste, on l'amène à l'écran.
    if (window.matchMedia?.('(max-width: 1023px)').matches) {
      requestAnimationFrame(() =>
        document.getElementById('detail-echeance')?.scrollIntoView({ behavior: 'smooth' }),
      )
    }
  }

  function renouvele(c: Convention) {
    setChoisieId(null)
    setFocus(false)
    setSucces(
      `Renouvellement enregistré : ${c.reference} est active jusqu'au ${dateFr(c.dateFin)}.`,
    )
    charger()
  }

  return (
    <div className="vue-partagee">
      <section className="volet-liste" aria-labelledby="titre-echeances">
        <div className="tete-volet">
          <h1 id="titre-echeances">Échéances</h1>
          <p className="discret mise-a-jour">
            Statuts mis à jour le {horodatage(liste.derniereMiseAJour)} · délai d'alerte :{' '}
            {liste.delaiAlerteJours} jours (paramètre administrateur)
          </p>
          <p className="discret">
            Lors de l’exécution de la tâche quotidienne, des rappels par courriel sont envoyés aux
            responsables des conventions concernées, selon ce délai.
          </p>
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
                className="onglet"
                onClick={() => {
                  setOnglet(cle)
                  setChoisieId(null)
                  setFocus(false)
                }}
              >
                {libelle} ({liste[cle].length})
              </button>
            ))}
          </div>
        </div>

        {succes && (
          <p className="message-succes" role="status">
            <Coche />
            {succes}
          </p>
        )}

        {!expirees && lignes.length > 0 && (
          <Frise
            lignes={lignes}
            jour={jour}
            etendue={Math.max(90, liste.delaiAlerteJours)}
            choisie={choisie}
            onChoisir={(c) => choisir(c, false)}
          />
        )}

        <div id="panneau-echeances" role="tabpanel" aria-labelledby={`onglet-${onglet}`}>
          {lignes.length === 0 ? (
            <p className="vide-liste">
              {expirees
                ? 'Aucune convention expirée sans renouvellement.'
                : `Aucune convention ne se termine dans les ${liste.delaiAlerteJours} prochains jours. Rien à faire pour l'instant.`}
            </p>
          ) : (
            (expirees
              ? [{ titre: 'Expirées sans renouvellement', lignes }]
              : tranches(lignes, jour)
            ).map((t) => (
              <div key={t.titre}>
                <h2 className="groupe-titre">
                  {t.titre} · {t.lignes.length}
                </h2>
                <ul className="lignes">
                  {t.lignes.map((c) => (
                    <LigneEcheance
                      key={c.id}
                      c={c}
                      ecart={joursEntre(jour, c.dateFin)}
                      expiree={expirees}
                      choisie={c.id === choisie?.id}
                      onVoir={() => choisir(c, false)}
                      onRenouveler={() => choisir(c, true)}
                    />
                  ))}
                </ul>
              </div>
            ))
          )}
        </div>
      </section>

      <section
        className={`volet-detail${choisieId !== null ? ' choisi' : ''}`}
        id="detail-echeance"
        aria-label="Détail de la convention"
      >
        {choisie && (
          <Detail
            key={choisie.id}
            c={choisie}
            jour={jour}
            expiree={expirees}
            responsable={responsables.find((r) => r.id === choisie.responsableSuiviId)}
            focus={focus}
            onEnregistre={renouvele}
          />
        )}
      </section>
    </div>
  )
}

interface PropsLigne {
  c: Convention
  ecart: number
  expiree: boolean
  choisie: boolean
  /** Affiche le détail à droite. */
  onVoir: () => void
  /** Affiche le détail et place le curseur dans le formulaire de renouvellement. */
  onRenouveler: () => void
}

function LigneEcheance({ c, ecart, expiree, choisie, onVoir, onRenouveler }: PropsLigne) {
  const urgent = !expiree && ecart < URGENT
  return (
    // Un clic n'importe où sur la ligne affiche le détail ; au clavier, c'est le bouton de l'intitulé.
    <li
      className={`ligne-echeance cliquable${choisie ? ' choisie' : ''}`}
      onClick={(e) => {
        if (!(e.target as HTMLElement).closest('a, button')) onVoir()
      }}
    >
      <div className="corps">
        <Link to={`/conventions/${c.id}`}>{c.reference}</Link>
        <div className="titre-ligne">
          {c.confidentielle && <Cadenas />}
          <button
            type="button"
            className="choix-ligne"
            aria-current={choisie ? 'true' : undefined}
            aria-controls="detail-echeance"
            onClick={onVoir}
          >
            {c.intitule}
          </button>
        </div>
        <div className="meta">
          {partenaires(c)} · fin le <span>{dateFr(c.dateFin)}</span>
        </div>
      </div>
      <div className="delai">
        <span className={urgent ? 'urgent' : undefined}>
          {urgent && <Triangle taille={11} />}{' '}
          <span>{expiree ? joursEcoules(-ecart) : joursRestants(ecart)}</span>
        </span>
        {!expiree && (
          <button
            type="button"
            className="bouton-secondaire"
            aria-label={`Renouveler ${c.reference}`}
            aria-controls="formulaire-renouvellement"
            onClick={onRenouveler}
          >
            Renouveler
          </button>
        )}
      </div>
    </li>
  )
}

interface PropsDetail {
  c: Convention
  jour: string
  expiree: boolean
  responsable?: Utilisateur
  focus: boolean
  onEnregistre: (c: Convention) => void
}

function Detail({ c, jour, expiree, responsable, focus, onEnregistre }: PropsDetail) {
  const ecart = joursEntre(jour, c.dateFin)
  return (
    <div className="detail">
      <div className="tete-detail">
        <div>
          <p className="code discret">{c.reference}</p>
          <h2>
            {c.confidentielle && <Cadenas taille={18} />}
            {c.intitule}
          </h2>
          <p className="discret">
            {partenaires(c)}
            {pays(c) && ` · ${pays(c)}`}
          </p>
        </div>
        <Link to={`/conventions/${c.id}`} className="lien">
          Fiche complète →
        </Link>
      </div>

      <dl className="details">
        <div>
          <dt>Date d'effet</dt>
          <dd>{dateFr(c.dateEffet)}</dd>
        </div>
        <div>
          <dt>Date de fin</dt>
          <dd>
            {dateFr(c.dateFin)} ·{' '}
            {expiree
              ? `expirée depuis ${-ecart} jour${-ecart > 1 ? 's' : ''}`
              : `dans ${ecart} jour${ecart > 1 ? 's' : ''}`}
          </dd>
        </div>
        <div>
          <dt>Type</dt>
          <dd>{c.type}</dd>
        </div>
        <div>
          <dt>Responsable de suivi</dt>
          <dd>{responsable ? `${responsable.prenom} ${responsable.nom}` : '—'}</dd>
        </div>
        <div>
          <dt>Tacite reconduction</dt>
          <dd>{c.taciteReconduction ? 'Oui' : 'Non'}</dd>
        </div>
        <div>
          <dt>Durée initiale</dt>
          <dd>{c.dureeMois ?? moisEntre(c.dateEffet, c.dateFin)} mois</dd>
        </div>
      </dl>

      {expiree ? (
        <div className="bloc-renouvellement">
          <h3>Convention expirée</h3>
          <p className="discret">
            Elle n'a pas été renouvelée avant sa fin. Ouvrez la fiche complète pour consulter ses
            documents et son historique.
          </p>
        </div>
      ) : (
        <FormulaireRenouvellement convention={c} focus={focus} onEnregistre={onEnregistre} />
      )}

      <p className="bandeau-info">
        <span>
          <strong>Si tacite reconduction = oui</strong> : à la date de fin, la convention est
          prolongée automatiquement de sa durée initiale ; sinon elle passe en « Expirée » (RG-06).
        </span>
      </p>
    </div>
  )
}

interface PropsRenouvellement {
  convention: Convention
  focus: boolean
  onEnregistre: (c: Convention) => void
}

/** Renouvellement (US-15) : nouvelle date de fin, proposée à fin + durée initiale, et PDF signé. */
function FormulaireRenouvellement({ convention: c, focus, onEnregistre }: PropsRenouvellement) {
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
    <form id="formulaire-renouvellement" className="pile" onSubmit={soumettre} noValidate>
      <div>
        <h3>Renouvellement de {c.reference}</h3>
        <p className="discret">
          La convention reste active ; seule sa date de fin change. Fin actuelle le{' '}
          {dateFr(c.dateFin)}, durée initiale {duree} mois.
        </p>
      </div>
      <div className="grille-champs">
        <div className="ligne-champ">
          <label htmlFor="nouvelle-date-fin">Nouvelle date de fin</label>
          <input
            id="nouvelle-date-fin"
            type="date"
            value={dateFin}
            min={c.dateFin}
            autoFocus={focus}
            onChange={(e) => setDateFin(e.target.value)}
          />
          <small className="aide-champ">Proposée : fin actuelle + durée initiale.</small>
        </div>
        <div className="ligne-champ">
          <span className="libelle-zone">PDF signé du renouvellement</span>
          <ZoneDepotPdf fichier={pdf} onChange={setPdf} libelle="Glisser le PDF ou" />
        </div>
      </div>
      {message && (
        <p className="message-erreur" role="alert">
          {message}
        </p>
      )}
      <div className="actions a-gauche">
        <button type="submit" className="bouton" disabled={envoiEnCours}>
          {envoiEnCours ? 'Enregistrement…' : 'Enregistrer le renouvellement'}
        </button>
      </div>
    </form>
  )
}

const MOIS_COURTS = [
  'Janv.',
  'Févr.',
  'Mars',
  'Avr.',
  'Mai',
  'Juin',
  'Juil.',
  'Août',
  'Sept.',
  'Oct.',
  'Nov.',
  'Déc.',
]

/** Premiers jours des mois à venir dans l'étendue de la frise. */
function debutsDeMois(jour: string, etendue: number) {
  const [a, m] = jour.split('-').map(Number)
  const reperes: { libelle: string; position: number }[] = []
  for (let i = 1; ; i++) {
    const premier = ajouterMois(`${a}-${String(m).padStart(2, '0')}-01`, i)
    const position = joursEntre(jour, premier)
    if (position > etendue) return reperes
    reperes.push({ libelle: MOIS_COURTS[Number(premier.split('-')[1]) - 1], position })
  }
}

interface PropsFrise {
  lignes: Convention[]
  jour: string
  etendue: number
  choisie?: Convention
  onChoisir: (c: Convention) => void
}

/**
 * Frise des prochains jours : un losange par convention, la zone de moins de 30 jours hachurée,
 * la convention choisie en latérite. Repère visuel : la liste en dessous reste la voie accessible.
 */
function Frise({ lignes, jour, etendue, choisie, onChoisir }: PropsFrise) {
  const position = (n: number) => `${(Math.min(Math.max(n, 0), etendue) / etendue) * 100}%`
  // Largeur de l'axe en pixels, pour écarter les losanges trop proches.
  const [largeur, setLargeur] = useState(0)
  const axe = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const element = axe.current
    if (!element) return
    const mesurer = () => setLargeur(element.clientWidth)
    mesurer()
    if (typeof ResizeObserver === 'undefined') return
    const observateur = new ResizeObserver(mesurer)
    observateur.observe(element)
    return () => observateur.disconnect()
  }, [])

  // Un seul losange par date de fin ; un clic passe d'une convention à l'autre de cette date.
  const parJour = new Map<number, Convention[]>()
  for (const c of lignes) {
    const ecart = joursEntre(jour, c.dateFin)
    parJour.set(ecart, [...(parJour.get(ecart) ?? []), c])
  }
  const groupes = [...parJour].sort(([a], [b]) => a - b)

  // Dates différentes : tous sur la même ligne, décalés juste assez pour ne pas se toucher.
  const abscisses = groupes.map(
    ([ecart]) => (Math.min(Math.max(ecart, 0), etendue) / etendue) * largeur,
  )
  for (let i = 1; i < abscisses.length; i++) {
    abscisses[i] = Math.max(abscisses[i], abscisses[i - 1] + ECART_LOSANGES)
  }
  for (let i = abscisses.length - 1; i >= 0; i--) {
    const borne = i === abscisses.length - 1 ? largeur : abscisses[i + 1] - ECART_LOSANGES
    abscisses[i] = Math.max(0, Math.min(abscisses[i], borne))
  }

  const ecartChoisie = choisie ? joursEntre(jour, choisie.dateFin) : 0
  const memeJour = choisie ? (parJour.get(ecartChoisie) ?? []) : []
  return (
    <div className="frise" aria-hidden="true">
      <div className="legende">
        <strong>Les {etendue} prochains jours</strong>
        <span className="discret">hachuré : moins de 30 jours</span>
      </div>
      <div className="axe" ref={axe}>
        <div className="zone-proche" style={{ width: position(URGENT) }} />
        <div className="origine" />
        <span className="auj">Auj.</span>
        {debutsDeMois(jour, etendue).map((r) => (
          <div key={r.position} className="repere" style={{ left: position(r.position) }}>
            <span>{r.libelle}</span>
          </div>
        ))}
        {groupes.map(([ecart, membres], i) => {
          const rang = membres.findIndex((c) => c.id === choisie?.id)
          const classes = ['losange']
          if (rang >= 0) classes.push('choisi')
          else if (ecart < URGENT) classes.push('proche')
          return (
            <button
              key={ecart}
              type="button"
              tabIndex={-1}
              title={
                membres.map((c) => `${c.reference} · ${c.intitule}`).join(' ; ') + ` · ${ecart} j`
              }
              className={classes.join(' ')}
              style={{ left: largeur > 0 ? abscisses[i] : position(ecart) }}
              onClick={() => onChoisir(membres[(rang + 1) % membres.length])}
            />
          )
        })}
      </div>
      {choisie && (
        <p className="selection-frise">
          <span className="losange-legende" />
          {choisie.reference} · {choisie.partenaires[0]?.nom ?? choisie.intitule} · {ecartChoisie} j
          {memeJour.length > 1 &&
            ` (${memeJour.findIndex((c) => c.id === choisie.id) + 1}/${memeJour.length} ce jour-là, cliquer le losange pour la suivante)`}
        </p>
      )}
    </div>
  )
}
