/**
 * Maquette M2 : création d'une convention et préremplissage par l'IA (US-04, US-05, US-09).
 * (1) dépôt du PDF ; (2) « Préremplir depuis le PDF » ; (3) champs proposés par l'IA encadrés
 * en pointillés et numérotés, modifiables, avec l'extrait du PDF d'où ils viennent ; (4) date de fin calculée (RG-02) ;
 * (5) rien n'est enregistré avant « Enregistrer en brouillon » (RG-11).
 */
import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router'
import {
  creerConvention,
  deposerVersion,
  ErreurAppel,
  extraireMetadonnees,
  lireConvention,
  listerPartenaires,
  listerResponsables,
  modifierConvention,
  normaliser,
} from '../../api/client'
import type { MetadonneesProposees, Partenaire, Utilisateur } from '../../api/types'
import { Alerte, Cadenas, Etincelle, Pdf, Rouage } from '../../composants/Icones'
import { ZoneDepotPdf } from '../../composants/ZoneDepotPdf'
import { TYPES_CONVENTION } from '../../api/catalogues'
import { ajouterMois, dateFr } from '../../outils/dates'

/** Champs du formulaire, tous en texte tant qu'ils sont saisis. */
interface Valeurs {
  reference: string
  intitule: string
  type: string
  objet: string
  responsableSuiviId: string
  dateSignature: string
  dateEffet: string
  dureeMois: string
  dateFinSaisie: string
  taciteReconduction: boolean
  confidentielle: boolean
}

type Champ = keyof Valeurs | 'partenaires'

/** Ordre des champs à l'écran (résumé des erreurs, numéros des passages de l'IA). */
const ORDRE: Champ[] = [
  'reference',
  'intitule',
  'objet',
  'type',
  'partenaires',
  'dateSignature',
  'dateEffet',
  'dureeMois',
  'dateFinSaisie',
  'taciteReconduction',
  'responsableSuiviId',
]
type Erreurs = Partial<Record<Champ, string>>

const VIDE: Valeurs = {
  reference: '',
  intitule: '',
  type: '',
  objet: '',
  responsableSuiviId: '',
  dateSignature: '',
  dateEffet: '',
  dureeMois: '',
  dateFinSaisie: '',
  taciteReconduction: false,
  confidentielle: false,
}

/** Copie de l'objet sans la clé donnée. */
function sans<T extends object>(objet: T, cle: PropertyKey): T {
  const copie = { ...objet }
  delete copie[cle as keyof T]
  return copie
}

/** Date de fin : calculée si la durée est saisie (RG-02), sinon saisie à la main. */
function dateFinDe(v: Valeurs, calculAutomatique = true): string {
  const duree = Number(v.dureeMois)
  if (calculAutomatique && v.dateEffet && v.dureeMois && Number.isInteger(duree) && duree > 0) {
    return ajouterMois(v.dateEffet, duree)
  }
  return v.dateFinSaisie
}

/** Mêmes règles que l'API, pour signaler les erreurs avant l'envoi (RG-01, RG-02, H-03). */
function valider(v: Valeurs, partenaires: number[], calculAutomatique = true): Erreurs {
  const e: Erreurs = {}
  if (!v.reference.trim()) e.reference = 'La référence est obligatoire.'
  if (!v.intitule.trim()) e.intitule = "L'intitulé est obligatoire."
  if (partenaires.length === 0) e.partenaires = 'Au moins un partenaire est obligatoire (RG-01).'
  if (!v.type) e.type = 'Le type est obligatoire (RG-01).'
  if (!v.responsableSuiviId)
    e.responsableSuiviId = 'Le responsable de suivi est obligatoire (RG-01).'
  if (!v.dateEffet) e.dateEffet = "La date d'effet est obligatoire (RG-01)."
  if (v.dureeMois) {
    const d = Number(v.dureeMois)
    if (!Number.isInteger(d) || d <= 0) e.dureeMois = 'La durée doit être un nombre entier de mois.'
  }
  const fin = dateFinDe(v, calculAutomatique)
  if (!fin && !e.dureeMois) e.dateFinSaisie = 'Saisissez la durée ou la date de fin (RG-02).'
  else if (fin && v.dateEffet && fin <= v.dateEffet) {
    e.dateFinSaisie = "La date de fin doit être postérieure à la date d'effet (RG-02)."
  } else if (fin && v.dateEffet && v.dureeMois && !v.taciteReconduction) {
    const attendue = ajouterMois(v.dateEffet, Number(v.dureeMois))
    if (fin !== attendue) e.dateFinSaisie = 'La date de fin doit correspondre à la durée (RG-02).'
  }
  return e
}

export function FormulaireConvention({ id }: { id?: number } = {}) {
  const naviguer = useNavigate()
  const [valeurs, setValeurs] = useState<Valeurs>(VIDE)
  const [partenaires, setPartenaires] = useState<number[]>([])
  const [pdf, setPdf] = useState<File | null>(null)
  const [catalogue, setCatalogue] = useState<Partenaire[]>([])
  const [responsables, setResponsables] = useState<Utilisateur[]>([])
  const [erreurs, setErreurs] = useState<Erreurs>({})
  const [messageGlobal, setMessageGlobal] = useState<string | null>(null)
  // Champs proposés par l'IA et non encore modifiés, avec l'extrait du PDF d'où ils viennent.
  const [proposes, setProposes] = useState<Partial<Record<Champ, string>>>({})
  const [messageIa, setMessageIa] = useState<string | null>(null)
  const [extractionEnCours, setExtractionEnCours] = useState(false)
  const [envoiEnCours, setEnvoiEnCours] = useState(false)
  const [chargementEdition, setChargementEdition] = useState(Boolean(id))
  const [conventionChargee, setConventionChargee] = useState(!id)
  const [finAutomatique, setFinAutomatique] = useState(!id)

  useEffect(() => {
    listerPartenaires()
      .then(setCatalogue)
      .catch(() => setCatalogue([]))
    listerResponsables()
      .then(setResponsables)
      .catch(() => setResponsables([]))
    if (!id) return
    lireConvention(id)
      .then((convention) => {
        setConventionChargee(true)
        setValeurs({
          reference: convention.reference,
          intitule: convention.intitule,
          type: convention.type,
          objet: convention.objet ?? '',
          responsableSuiviId: String(convention.responsableSuiviId),
          dateSignature: convention.dateSignature ?? '',
          dateEffet: convention.dateEffet,
          dureeMois: convention.dureeMois ? String(convention.dureeMois) : '',
          dateFinSaisie: convention.dateFin,
          taciteReconduction: convention.taciteReconduction,
          confidentielle: convention.confidentielle,
        })
        setPartenaires(convention.partenaires.map((partenaire) => partenaire.id))
      })
      .catch((e: unknown) =>
        setMessageGlobal(
          e instanceof Error ? e.message : 'La convention ne peut pas être chargée.',
        ),
      )
      .finally(() => setChargementEdition(false))
  }, [id])

  /** Une saisie de l'utilisateur retire la marque « proposé par l'IA » du champ. */
  function modifier<K extends keyof Valeurs>(champ: K, valeur: Valeurs[K]) {
    setValeurs((v) => ({ ...v, [champ]: valeur }))
    if (id && (champ === 'dateEffet' || champ === 'dureeMois')) {
      setFinAutomatique(!valeurs.taciteReconduction)
    }
    setProposes((p) => sans(p, champ))
    setErreurs((e) => sans(e, champ))
    setMessageGlobal(null)
  }

  function changerPartenaires(ids: number[]) {
    setPartenaires(ids)
    setProposes((p) => sans(p, 'partenaires'))
    setErreurs((e) => sans(e, 'partenaires'))
    setMessageGlobal(null)
  }

  /** Applique les propositions de l'IA : seuls les champs trouvés sont remplis. */
  function appliquer(m: MetadonneesProposees) {
    const nouvelles: Partial<Valeurs> = {}
    const marques: Partial<Record<Champ, string>> = {}
    const avertissements = [...m.avertissements]
    const poser = (champ: keyof Valeurs, valeur: string | null, extrait: string | null) => {
      if (valeur === null || valeur === '') return
      nouvelles[champ] = valeur as never
      marques[champ] = extrait ?? 'Valeur déduite par le composant IA'
    }
    poser('reference', m.reference.valeur, m.reference.extrait)
    poser('dateSignature', m.dateSignature.valeur, m.dateSignature.extrait)
    poser('dateEffet', m.dateEffet.valeur, m.dateEffet.extrait)
    poser('objet', m.objet.valeur, m.objet.extrait)
    poser('intitule', m.intitule?.valeur ?? null, m.intitule?.extrait ?? null)
    const type = TYPES_CONVENTION.find(
      (t) => normaliser(t) === normaliser(m.typeConvention?.valeur ?? ''),
    )
    if (type) poser('type', type, m.typeConvention.extrait)
    if (m.taciteReconduction && m.taciteReconduction.valeur !== null) {
      nouvelles.taciteReconduction = m.taciteReconduction.valeur
      marques.taciteReconduction =
        m.taciteReconduction.extrait ?? 'Valeur déduite par le composant IA'
    }
    if (m.responsableSuivi?.valeur) {
      const cite = normaliser(m.responsableSuivi.valeur)
      const sansMention = (t: string) => normaliser(t.replace(/\(fictif\)/i, '')).trim()
      const trouve = responsables.find((r) => {
        const nom = sansMention(`${r.prenom} ${r.nom}`)
        return nom === cite || nom.includes(cite) || cite.includes(nom)
      })
      if (trouve) {
        poser('responsableSuiviId', String(trouve.id), m.responsableSuivi.extrait)
      } else {
        avertissements.push(
          `Responsable de suivi proposé non trouvé : « ${m.responsableSuivi.valeur} ». Choisissez-le dans la liste.`,
        )
      }
    }
    if (m.dureeMois.valeur !== null) {
      poser('dureeMois', String(m.dureeMois.valeur), m.dureeMois.extrait)
    } else {
      poser('dateFinSaisie', m.dateFin.valeur, m.dateFin.extrait)
    }
    if (m.partenaire.valeur) {
      const nom = m.partenaire.valeur.toLowerCase()
      const trouve = catalogue.find((p) => p.nom.toLowerCase().includes(nom))
      if (trouve) {
        setPartenaires((ids) => (ids.includes(trouve.id) ? ids : [...ids, trouve.id]))
        marques.partenaires = m.partenaire.extrait ?? m.partenaire.valeur
      } else {
        avertissements.push(
          `Partenaire proposé non trouvé : « ${m.partenaire.valeur} ». Créez-le d'abord dans Partenaires.`,
        )
      }
    }
    setValeurs((v) => ({ ...v, ...nouvelles }))
    setProposes(marques)
    setErreurs({})
    setMessageIa(
      [
        "L'IA a rempli les champs encadrés en pointillés. Chaque champ porte un numéro qui renvoie au passage du PDF : vérifiez-les ; toute modification retire la marque. Rien n'est enregistré sans votre validation.",
        ...avertissements,
      ].join(' '),
    )
  }

  /** Message après un échec : PDF illisible (422) et IA arrêtée (503) ne se disent pas pareil. */
  function messageExtraction(e: unknown): string {
    if (e instanceof ErreurAppel && e.detail?.code === 'IA_INDISPONIBLE') {
      return `${e.message} Saisissez les champs vous-même, ou réessayez plus tard.`
    }
    if (e instanceof ErreurAppel && e.statut === 422) return e.message
    return 'Le préremplissage a échoué. Vous pouvez saisir les champs vous-même.'
  }

  async function preremplir() {
    if (!pdf) return
    setExtractionEnCours(true)
    setMessageIa(null)
    try {
      appliquer(await extraireMetadonnees(pdf))
    } catch (e) {
      setProposes({})
      setMessageIa(messageExtraction(e))
    } finally {
      setExtractionEnCours(false)
    }
  }

  async function enregistrer(e: FormEvent) {
    e.preventDefault()
    const trouvees = valider(valeurs, partenaires, finAutomatique)
    setErreurs(trouvees)
    if (Object.keys(trouvees).length > 0) {
      setMessageGlobal("L'enregistrement est refusé : corrigez les champs signalés.")
      return
    }
    setMessageGlobal(null)
    setEnvoiEnCours(true)
    try {
      const donnees = {
        reference: valeurs.reference.trim(),
        intitule: valeurs.intitule.trim(),
        objet: valeurs.objet.trim() || undefined,
        type: valeurs.type,
        partenaireIds: partenaires,
        responsableSuiviId: Number(valeurs.responsableSuiviId),
        dateSignature: valeurs.dateSignature || undefined,
        dateEffet: valeurs.dateEffet,
        dureeMois: valeurs.dureeMois ? Number(valeurs.dureeMois) : undefined,
        dateFin: dateFinDe(valeurs, finAutomatique),
        taciteReconduction: valeurs.taciteReconduction,
        confidentielle: valeurs.confidentielle,
      }
      const convention = id ? await modifierConvention(id, donnees) : await creerConvention(donnees)
      if (pdf && !id) await deposerVersion(convention.id, pdf)
      naviguer(`/conventions/${convention.id}`, {
        state: id ? { modifiee: true } : { creee: true },
      })
    } catch (err) {
      if (err instanceof ErreurAppel && err.detail?.champs?.length) {
        const parChamp: Erreurs = {}
        for (const c of err.detail.champs) parChamp[c as Champ] = err.detail.message
        setErreurs(parChamp)
      }
      setMessageGlobal(err instanceof Error ? err.message : "L'enregistrement a échoué.")
    } finally {
      setEnvoiEnCours(false)
    }
  }

  const dateFin = dateFinDe(valeurs, finAutomatique)
  const finCalculee = Boolean(valeurs.dureeMois && finAutomatique)
  // Échec de l'extraction (PDF illisible ou composant arrêté) : affiché comme une erreur.
  const scanne =
    messageIa?.startsWith('Texte non lisible') || messageIa?.startsWith('Le composant PDF')

  if (chargementEdition) return <p>Chargement de la convention…</p>
  if (id && !conventionChargee) {
    return (
      <section>
        <h1>Modifier la convention</h1>
        <p className="message-erreur" role="alert">
          {messageGlobal || 'La convention ne peut pas être chargée.'}
        </p>
        <Link to="/conventions">Retour à la liste</Link>
      </section>
    )
  }

  /** Ligne du formulaire : libellé, champ, marque IA et message d'erreur. */
  /** Ordre des champs à l'écran : il donne le numéro des passages proposés par l'IA. */
  const numeros = new Map(ORDRE.filter((c) => proposes[c]).map((c, i) => [c, i + 1] as const))

  /** Ligne du formulaire : libellé au-dessus, champ, marque IA numérotée, message d'erreur. */
  function ligne(champ: Champ, libelle: string, obligatoire: boolean, controle: ReactNode) {
    return (
      <div className={`ligne-champ${proposes[champ] ? ' propose-ia' : ''}`}>
        <label htmlFor={`champ-${champ}`}>
          {libelle}
          {!obligatoire && <span className="facultatif"> (facultatif)</span>}
        </label>
        <div>
          {controle}
          {proposes[champ] && (
            <small className="marque-ia" title={proposes[champ]}>
              <span className="numero-ia" aria-hidden="true">
                {numeros.get(champ)}
              </span>
              <span>
                <strong>proposé par l'IA</strong> · « {proposes[champ]} »
              </span>
            </small>
          )}
          {erreurs[champ] && (
            <small className="erreur-champ" id={`erreur-${champ}`}>
              {erreurs[champ]}
            </small>
          )}
        </div>
      </div>
    )
  }

  /** Attributs communs d'accessibilité d'un champ. */
  const attributs = (champ: Champ) => ({
    id: `champ-${champ}`,
    'aria-invalid': Boolean(erreurs[champ]),
    'aria-describedby': erreurs[champ] ? `erreur-${champ}` : undefined,
  })

  const restants = catalogue.filter((p) => !partenaires.includes(p.id))
  const listeErreurs = ORDRE.filter((c) => erreurs[c])

  return (
    <div className={id ? 'ecran-saisie sans-document' : 'ecran-saisie'}>
      {!id && (
        <aside className="volet-document" aria-label="Document PDF">
          <p className="entete-document">
            <Pdf />
            {pdf ? pdf.name : 'PDF de la convention'}
          </p>
          <ZoneDepotPdf fichier={pdf} onChange={setPdf} />
          <button
            type="button"
            className="bouton-secondaire"
            onClick={preremplir}
            disabled={!pdf || extractionEnCours}
          >
            {extractionEnCours ? <Rouage /> : <Etincelle />}
            {extractionEnCours ? 'Lecture du PDF…' : 'Préremplir depuis le PDF'}
          </button>
          {numeros.size > 0 ? (
            <div className="pile">
              <p className="discret">
                Passages du PDF d'où viennent les propositions ; le numéro renvoie au champ.
              </p>
              <ol className="passages">
                {[...numeros].map(([champ, n]) => (
                  <li key={champ}>
                    <span className="numero-ia" aria-hidden="true">
                      {n}
                    </span>
                    <span>
                      <span className="visuellement-cache">Passage {n} : </span>
                      <mark>{proposes[champ]}</mark>
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          ) : (
            <p className="discret">
              Déposez le PDF signé : l'IA propose les champs qu'elle y trouve, vous les vérifiez.
              Vous pouvez aussi tout saisir vous-même.
            </p>
          )}
        </aside>
      )}

      <div className="volet-formulaire">
        <nav className="fil-ariane" aria-label="Fil d'Ariane">
          <Link to="/conventions">Conventions</Link>
          <span aria-hidden="true">/</span>
          <span>{id ? 'Modifier la convention' : 'Nouvelle convention'}</span>
        </nav>
        <form onSubmit={enregistrer} noValidate>
          <h1>{id ? 'Modifier la convention' : 'Nouvelle convention'}</h1>

          {messageIa && (
            <p className={scanne ? 'message-erreur' : 'message-ia'} role="status">
              {scanne ? <Alerte /> : <Etincelle />}
              <span>{messageIa}</span>
            </p>
          )}

          {messageGlobal && (
            <div className="resume-erreurs" role="alert">
              <strong>{messageGlobal}</strong>
              {listeErreurs.length > 0 && (
                <ul>
                  {listeErreurs.map((c) => (
                    <li key={c}>
                      <a href={`#champ-${c}`}>{erreurs[c]}</a>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <section className="section-formulaire" aria-labelledby="section-identification">
            <h2 id="section-identification">Identification</h2>
            {ligne(
              'reference',
              'Référence',
              true,
              <input
                {...attributs('reference')}
                value={valeurs.reference}
                onChange={(e) => modifier('reference', e.target.value)}
              />,
            )}
            {ligne(
              'intitule',
              'Intitulé',
              true,
              <input
                {...attributs('intitule')}
                value={valeurs.intitule}
                onChange={(e) => modifier('intitule', e.target.value)}
              />,
            )}
            {ligne(
              'objet',
              'Objet',
              false,
              <textarea
                {...attributs('objet')}
                rows={2}
                value={valeurs.objet}
                onChange={(e) => modifier('objet', e.target.value)}
              />,
            )}
            {ligne(
              'type',
              'Type',
              true,
              <select
                {...attributs('type')}
                value={valeurs.type}
                onChange={(e) => modifier('type', e.target.value)}
              >
                <option value="">Choisir…</option>
                {TYPES_CONVENTION.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>,
            )}
          </section>

          <section className="section-formulaire" aria-labelledby="section-partenaires">
            <h2 id="section-partenaires">Partenaires</h2>
            {ligne(
              'partenaires',
              'Partenaire(s)',
              true,
              <div className="partenaires-choisis">
                {partenaires.map((id) => {
                  const p = catalogue.find((x) => x.id === id)
                  return (
                    <span key={id} className="pastille">
                      {p?.nom ?? `Partenaire ${id}`}
                      <button
                        type="button"
                        aria-label={`Retirer ${p?.nom ?? id}`}
                        onClick={() => changerPartenaires(partenaires.filter((x) => x !== id))}
                      >
                        ×
                      </button>
                    </span>
                  )
                })}
                <select
                  {...attributs('partenaires')}
                  aria-label="Ajouter un partenaire"
                  value=""
                  onChange={(e) => changerPartenaires([...partenaires, Number(e.target.value)])}
                >
                  <option value="">Ajouter un partenaire…</option>
                  {restants.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nom}
                    </option>
                  ))}
                </select>
              </div>,
            )}
            <p className="aide-champ">
              Absent de la liste ? <Link to="/partenaires/nouveau">Enregistrez-le d'abord</Link>.
            </p>
          </section>

          <section className="section-formulaire" aria-labelledby="section-dates">
            <h2 id="section-dates">Dates</h2>
            <div className="grille-champs">
              {ligne(
                'dateSignature',
                'Date de signature',
                false,
                <input
                  {...attributs('dateSignature')}
                  type="date"
                  value={valeurs.dateSignature}
                  onChange={(e) => modifier('dateSignature', e.target.value)}
                />,
              )}
              {ligne(
                'dateEffet',
                "Date d'effet",
                true,
                <input
                  {...attributs('dateEffet')}
                  type="date"
                  value={valeurs.dateEffet}
                  onChange={(e) => modifier('dateEffet', e.target.value)}
                />,
              )}
              {ligne(
                'dureeMois',
                'Durée (mois)',
                false,
                <input
                  {...attributs('dureeMois')}
                  type="number"
                  min={1}
                  value={valeurs.dureeMois}
                  onChange={(e) => modifier('dureeMois', e.target.value)}
                />,
              )}
              {ligne(
                'dateFinSaisie',
                'Date de fin',
                true,
                finCalculee ? (
                  <output {...attributs('dateFinSaisie')} className="valeur-calculee">
                    {dateFin ? `${dateFr(dateFin)} (calculée)` : '—'}
                  </output>
                ) : (
                  <input
                    {...attributs('dateFinSaisie')}
                    type="date"
                    value={valeurs.dateFinSaisie}
                    onChange={(e) => {
                      setFinAutomatique(false)
                      modifier('dateFinSaisie', e.target.value)
                    }}
                  />
                ),
              )}
            </div>
            <p className="aide-champ">
              Avec une durée, la date de fin est calculée : date d'effet + durée (RG-02).
            </p>
          </section>

          <section className="section-formulaire" aria-labelledby="section-options">
            <h2 id="section-options">Options</h2>
            <label className="case">
              <input
                type="checkbox"
                checked={valeurs.taciteReconduction}
                onChange={(e) => modifier('taciteReconduction', e.target.checked)}
              />
              Tacite reconduction
            </label>
            {proposes.taciteReconduction && (
              <small className="marque-ia" title={proposes.taciteReconduction}>
                <span className="numero-ia" aria-hidden="true">
                  {numeros.get('taciteReconduction')}
                </span>
                <span>
                  <strong>proposé par l'IA</strong> · « {proposes.taciteReconduction} »
                </span>
              </small>
            )}
            <label className="case">
              <input
                type="checkbox"
                checked={valeurs.confidentielle}
                onChange={(e) => modifier('confidentielle', e.target.checked)}
              />
              <Cadenas />
              Convention confidentielle
            </label>
          </section>

          <section className="section-formulaire" aria-labelledby="section-suivi">
            <h2 id="section-suivi">Suivi</h2>
            {ligne(
              'responsableSuiviId',
              'Responsable de suivi',
              true,
              <select
                {...attributs('responsableSuiviId')}
                value={valeurs.responsableSuiviId}
                onChange={(e) => modifier('responsableSuiviId', e.target.value)}
              >
                <option value="">Choisir…</option>
                {responsables.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.prenom} {r.nom}
                  </option>
                ))}
              </select>,
            )}
          </section>

          <div className="barre-collante">
            <p className="a-verifier" aria-live="polite">
              {numeros.size > 0 ? (
                <>
                  <strong>
                    {numeros.size} champ{numeros.size > 1 ? 's' : ''} proposé
                    {numeros.size > 1 ? 's' : ''}
                  </strong>{' '}
                  reste{numeros.size > 1 ? 'nt' : ''} à vérifier
                </>
              ) : id ? (
                "Rien n'est enregistré avant « Enregistrer les modifications »."
              ) : (
                "Rien n'est enregistré avant « Enregistrer en brouillon »."
              )}
            </p>
            <Link to="/conventions" className="bouton-tertiaire">
              Annuler
            </Link>
            <button type="submit" className="bouton" disabled={envoiEnCours}>
              {envoiEnCours
                ? 'Enregistrement…'
                : id
                  ? 'Enregistrer les modifications'
                  : 'Enregistrer en brouillon'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
