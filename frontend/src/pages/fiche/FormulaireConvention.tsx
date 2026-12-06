/**
 * Maquette M2 : création d'une convention et préremplissage par l'IA (US-04, US-05, US-09).
 * (1) dépôt du PDF ; (2) « Préremplir depuis le PDF » ; (3) champs proposés par l'IA en jaune,
 * modifiables, avec l'extrait du PDF d'où ils viennent ; (4) date de fin calculée (RG-02) ;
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
} from '../../api/client'
import type { MetadonneesProposees, Partenaire, Utilisateur } from '../../api/types'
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
        setMessageGlobal(e instanceof Error ? e.message : 'La convention ne peut pas être chargée.'),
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
        "Champs en jaune proposés par l'IA : vérifiez-les et corrigez-les avant d'enregistrer. Rien n'est enregistré sans votre validation.",
        ...avertissements,
      ].join(' '),
    )
  }

  async function preremplir() {
    if (!pdf) return
    setExtractionEnCours(true)
    setMessageIa(null)
    try {
      appliquer(await extraireMetadonnees(pdf))
    } catch (e) {
      setProposes({})
      setMessageIa(
        e instanceof ErreurAppel && e.statut === 422
          ? e.message
          : 'Le préremplissage a échoué. Vous pouvez saisir les champs vous-même.',
      )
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
      const convention = id
        ? await modifierConvention(id, donnees)
        : await creerConvention(donnees)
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
  const scanne = messageIa?.startsWith('Texte non lisible')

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
  function ligne(champ: Champ, libelle: string, obligatoire: boolean, controle: ReactNode) {
    return (
      <div className={`ligne-champ${proposes[champ] ? ' propose-ia' : ''}`}>
        <label htmlFor={`champ-${champ}`}>
          {libelle}
          {obligatoire && ' *'}
        </label>
        <div>
          {controle}
          {proposes[champ] && (
            <small className="marque-ia" title={proposes[champ]}>
              proposé par l'IA · « {proposes[champ]} »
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

  return (
    <section>
      <h1>{id ? 'Modifier la convention' : 'Nouvelle convention'}</h1>

      {!id && (
        <div className="bandeau-pdf">
          <ZoneDepotPdf fichier={pdf} onChange={setPdf} />
          <button
            type="button"
            className="bouton"
            onClick={preremplir}
            disabled={!pdf || extractionEnCours}
          >
            {extractionEnCours ? 'Lecture du PDF…' : 'Préremplir depuis le PDF'}
          </button>
        </div>
      )}

      {messageIa && (
        <p className={scanne ? 'message-erreur' : 'message-ia'} role="status">
          {messageIa}
        </p>
      )}

      <form className="formulaire-convention" onSubmit={enregistrer} noValidate>
        <div className="colonne">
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
                <option value="">+ ajouter</option>
                {restants.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nom}
                  </option>
                ))}
              </select>
            </div>,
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
        </div>

        <div className="colonne">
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
          <label className="case">
            <input
              type="checkbox"
              checked={valeurs.taciteReconduction}
              onChange={(e) => modifier('taciteReconduction', e.target.checked)}
            />
            Tacite reconduction
          </label>
          <label className="case">
            <input
              type="checkbox"
              checked={valeurs.confidentielle}
              onChange={(e) => modifier('confidentielle', e.target.checked)}
            />
            Convention confidentielle
          </label>
        </div>

        {messageGlobal && (
          <p className="message-erreur pleine-largeur" role="alert">
            {messageGlobal}
          </p>
        )}

        <div className="actions pleine-largeur">
          <Link to="/conventions" className="bouton-secondaire">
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
    </section>
  )
}
