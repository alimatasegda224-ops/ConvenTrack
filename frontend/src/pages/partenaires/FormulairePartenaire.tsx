/**
 * Enregistrement d'un partenaire (US-03).
 * Critère d'acceptation : un partenaire de même nom, ou de même sigle, dans le même pays
 * fait afficher « Partenaire déjà existant » avec un lien vers sa fiche ; aucun doublon
 * n'est créé sans confirmation.
 */
import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { creerPartenaire, ErreurAppel } from '../../api/client'
import type { NouveauPartenaire } from '../../api/types'
import { TYPES_ORGANISATION } from '../../donnees/fictives'

interface Valeurs {
  nom: string
  sigle: string
  typeOrganisation: string
  pays: string
  ville: string
  siteWeb: string
  contacts: string
}

type Erreurs = Partial<Record<keyof Valeurs, string>>

const VIDE: Valeurs = {
  nom: '',
  sigle: '',
  typeOrganisation: '',
  pays: '',
  ville: '',
  siteWeb: '',
  contacts: '',
}

/** Champs obligatoires de la table partenaire (L2 5.2) : nom, type d'organisation, pays. */
function valider(v: Valeurs): Erreurs {
  const e: Erreurs = {}
  if (!v.nom.trim()) e.nom = 'Le nom est obligatoire.'
  if (!v.typeOrganisation) e.typeOrganisation = "Le type d'organisation est obligatoire."
  if (!v.pays.trim()) e.pays = 'Le pays est obligatoire.'
  return e
}

export function FormulairePartenaire() {
  const naviguer = useNavigate()
  // Filtres de la liste (?q=…&pays=…), gardés pour le retour.
  const { search } = useLocation()
  const liste = { pathname: '/partenaires', search }
  const [valeurs, setValeurs] = useState<Valeurs>(VIDE)
  const [erreurs, setErreurs] = useState<Erreurs>({})
  const [doublonId, setDoublonId] = useState<number | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [envoiEnCours, setEnvoiEnCours] = useState(false)

  function modifier(champ: keyof Valeurs, valeur: string) {
    setValeurs((v) => ({ ...v, [champ]: valeur }))
    setErreurs((e) => ({ ...e, [champ]: undefined }))
    setDoublonId(null) // les données ont changé : le doublon est à revérifier
  }

  async function envoyer(confirmerDoublon: boolean) {
    const trouvees = valider(valeurs)
    setErreurs(trouvees)
    if (Object.keys(trouvees).length > 0) {
      setMessage("L'enregistrement est refusé : corrigez les champs signalés.")
      return
    }
    setMessage(null)
    setEnvoiEnCours(true)
    const donnees: NouveauPartenaire = {
      nom: valeurs.nom.trim(),
      sigle: valeurs.sigle.trim() || undefined,
      typeOrganisation: valeurs.typeOrganisation,
      pays: valeurs.pays.trim(),
      ville: valeurs.ville.trim() || undefined,
      siteWeb: valeurs.siteWeb.trim() || undefined,
      contacts: valeurs.contacts.trim() || undefined,
      confirmerDoublon,
    }
    try {
      const partenaire = await creerPartenaire(donnees)
      naviguer({ pathname: `/partenaires/${partenaire.id}`, search }, { state: { cree: true } })
    } catch (err) {
      if (err instanceof ErreurAppel && err.statut === 409 && err.detail?.idExistant) {
        setDoublonId(err.detail.idExistant)
      } else {
        setMessage(err instanceof Error ? err.message : "L'enregistrement a échoué.")
      }
    } finally {
      setEnvoiEnCours(false)
    }
  }

  function soumettre(e: FormEvent) {
    e.preventDefault()
    void envoyer(false)
  }

  function ligne(champ: keyof Valeurs, libelle: string, obligatoire: boolean, controle: ReactNode) {
    return (
      <div className="ligne-champ">
        <label htmlFor={`champ-${champ}`}>
          {libelle}
          {!obligatoire && <span className="facultatif"> (facultatif)</span>}
        </label>
        <div>
          {controle}
          {erreurs[champ] && (
            <small className="erreur-champ" id={`erreur-${champ}`}>
              {erreurs[champ]}
            </small>
          )}
        </div>
      </div>
    )
  }

  const attributs = (champ: keyof Valeurs) => ({
    id: `champ-${champ}`,
    value: valeurs[champ],
    'aria-invalid': Boolean(erreurs[champ]),
    'aria-describedby': erreurs[champ] ? `erreur-${champ}` : undefined,
    onChange: (e: { target: { value: string } }) => modifier(champ, e.target.value),
  })

  return (
    <section className="pile">
      <nav className="fil-ariane" aria-label="Fil d'Ariane">
        <Link to={liste}>← Partenaires</Link>
        <span aria-hidden="true">›</span>
        <span>Nouveau partenaire</span>
      </nav>
      <div className="titre-page">
        <div>
          <h1>Nouveau partenaire</h1>
          <p className="discret">
            Avant l'enregistrement, ConvenTrack vérifie qu'il n'existe pas déjà dans ce pays.
          </p>
        </div>
      </div>

      {doublonId !== null && (
        <div className="message-doublon" role="alert">
          <p>
            <strong>Partenaire déjà existant</strong> : un partenaire de même nom ou de même sigle
            existe dans ce pays. L'enregistrement est bloqué jusqu'à votre choix.
          </p>
          <div className="actions-doublon">
            <Link
              to={{ pathname: `/partenaires/${doublonId}`, search }}
              className="bouton-secondaire"
            >
              Voir sa fiche
            </Link>
            <button
              type="button"
              className="bouton-secondaire"
              disabled={envoiEnCours}
              onClick={() => void envoyer(true)}
            >
              Créer quand même
            </button>
            <button type="button" className="bouton-tertiaire" onClick={() => setDoublonId(null)}>
              Modifier la saisie
            </button>
          </div>
        </div>
      )}

      <form className="formulaire-simple" onSubmit={soumettre} noValidate>
        {ligne('nom', 'Nom', true, <input {...attributs('nom')} />)}
        {ligne('sigle', 'Sigle', false, <input {...attributs('sigle')} />)}
        {ligne(
          'typeOrganisation',
          "Type d'organisation",
          true,
          <select {...attributs('typeOrganisation')}>
            <option value="">Choisir…</option>
            {TYPES_ORGANISATION.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>,
        )}
        {ligne('pays', 'Pays', true, <input {...attributs('pays')} />)}
        {ligne('ville', 'Ville', false, <input {...attributs('ville')} />)}
        {ligne('siteWeb', 'Site web', false, <input type="url" {...attributs('siteWeb')} />)}
        {ligne(
          'contacts',
          'Contact(s)',
          false,
          <textarea rows={3} placeholder="Nom, fonction, courriel" {...attributs('contacts')} />,
        )}

        {message && (
          <p className="resume-erreurs" role="alert">
            {message}
          </p>
        )}

        <div className="actions">
          <Link to={liste} className="bouton-tertiaire">
            Annuler
          </Link>
          <button type="submit" className="bouton" disabled={envoiEnCours || doublonId !== null}>
            {envoiEnCours ? 'Enregistrement…' : 'Enregistrer'}
          </button>
        </div>
      </form>
    </section>
  )
}
