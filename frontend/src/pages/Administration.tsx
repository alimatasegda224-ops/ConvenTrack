/**
 * Administration (US-02, RG-05) : comptes et profils, délai d'alerte des échéances.
 * Critère d'US-02 : l'administrateur crée le compte d'Issouf avec le profil Responsable de suivi ;
 * à sa connexion, Issouf ne voit ni le menu Administration ni la création de convention.
 * L'historique des modifications (US-19, Could) n'est pas dans ce lot.
 */
import { useEffect, useState, type FormEvent } from 'react'
import {
  changerActivation,
  creerCompte,
  DELAI_ALERTE_MAX,
  DELAI_ALERTE_MIN,
  ErreurAppel,
  lireDelaiAlerte,
  listerComptes,
  modifierDelaiAlerte,
} from '../api/client'
import type { Compte, NouveauCompte, Profil } from '../api/types'
import { Alerte, Coche, IconeStatut } from '../composants/Icones'
import { LIBELLES_PROFIL } from '../session/droits'
import { useSession } from '../session/useSession'

/** Profils attribuables (US-02) ; le profil Administrateur n'est pas proposé ici. */
const PROFILS_ATTRIBUABLES: Profil[] = ['GESTIONNAIRE', 'RESPONSABLE_SUIVI', 'JURISTE', 'DIRECTION']
const LONGUEUR_MOT_DE_PASSE = 8

export function Administration() {
  const { utilisateur } = useSession()
  const [comptes, setComptes] = useState<Compte[] | null>(null)
  const [creation, setCreation] = useState(false)
  // Désactivation confirmée dans la ligne même, plutôt que par une boîte modale.
  const [aDesactiver, setADesactiver] = useState<number | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)

  useEffect(() => {
    listerComptes()
      .then(setComptes)
      .catch((e: Error) => setErreur(e.message))
  }, [])

  if (!utilisateur) return null

  async function basculer(c: Compte) {
    if (!utilisateur) return
    try {
      setADesactiver(null)
      const modifie = await changerActivation(c.id, !c.actif, utilisateur)
      setComptes((liste) => liste && liste.map((x) => (x.id === modifie.id ? modifie : x)))
      setErreur(null)
      setMessage(`Compte « ${c.identifiant} » ${modifie.actif ? 'réactivé' : 'désactivé'}.`)
    } catch (e) {
      setMessage(null)
      setErreur(e instanceof Error ? e.message : 'La modification a échoué.')
    }
  }

  return (
    <section className="fiche">
      <div className="titre-page">
        <div>
          <h1>Administration</h1>
          <p className="discret">Comptes, profils et paramètres de ConvenTrack.</p>
        </div>
      </div>

      {message && (
        <p className="message-succes" role="status">
          <Coche />
          {message}
        </p>
      )}
      {erreur && (
        <p className="message-erreur" role="alert">
          <Alerte />
          {erreur}
        </p>
      )}

      <div className="deux-colonnes">
        <div className="carte">
          <h2>Comptes {comptes && `(${comptes.length})`}</h2>
          {!comptes ? (
            <p className="chargement">Chargement des comptes…</p>
          ) : (
            <div className="tableau-defilant">
              <table>
                <caption className="visuellement-cache">Comptes des utilisateurs</caption>
                <thead>
                  <tr>
                    <th scope="col">Identifiant</th>
                    <th scope="col">Nom</th>
                    <th scope="col">Profil</th>
                    <th scope="col">État</th>
                    <th scope="col">
                      <span className="visuellement-cache">Action</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {comptes.map((c) => (
                    <tr key={c.id}>
                      <td>{c.identifiant}</td>
                      <td>
                        {c.prenom} {c.nom}
                        <span className="pays-ligne">{c.courriel}</span>
                      </td>
                      <td>{LIBELLES_PROFIL[c.profil]}</td>
                      <td>
                        <span className={`etat-compte${c.actif ? '' : ' desactive'}`}>
                          {c.actif ? (
                            <IconeStatut statut="ACTIVE" />
                          ) : (
                            <IconeStatut statut="RESILIEE" />
                          )}
                          {c.actif ? 'Actif' : 'Désactivé'}
                        </span>
                      </td>
                      <td>
                        {c.id === utilisateur.id ? (
                          <span className="compte-courant">Votre compte</span>
                        ) : aDesactiver === c.id ? (
                          <span className="actions a-gauche">
                            <button
                              type="button"
                              className="bouton bouton-danger"
                              onClick={() => void basculer(c)}
                            >
                              Confirmer la désactivation
                            </button>
                            <button
                              type="button"
                              className="bouton-tertiaire"
                              onClick={() => setADesactiver(null)}
                            >
                              Annuler
                            </button>
                          </span>
                        ) : (
                          <button
                            type="button"
                            className={`bouton-secondaire${c.actif ? ' bouton-desactiver' : ''}`}
                            aria-label={`${c.actif ? 'Désactiver' : 'Réactiver'} ${c.identifiant}`}
                            onClick={() => (c.actif ? setADesactiver(c.id) : void basculer(c))}
                          >
                            {c.actif ? 'Désactiver' : 'Réactiver'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="pile">
          {creation ? (
            <FormulaireCompte
              onAnnuler={() => setCreation(false)}
              onCree={(c) => {
                setComptes((liste) => liste && [...liste, c])
                setCreation(false)
                setErreur(null)
                setMessage(
                  `Compte « ${c.identifiant} » créé avec le profil ${LIBELLES_PROFIL[c.profil]}.`,
                )
              }}
            />
          ) : (
            <div className="carte">
              <h2>Nouveau compte</h2>
              <p className="discret">
                Le compte reçoit un mot de passe provisoire, à changer à la première connexion.
              </p>
              <div className="actions a-gauche espace-haut">
                <button
                  type="button"
                  className="bouton"
                  onClick={() => {
                    setMessage(null)
                    setCreation(true)
                  }}
                >
                  + Nouveau compte
                </button>
              </div>
            </div>
          )}
          <ParametreDelai />
        </div>
      </div>
    </section>
  )
}

/** Mot de passe provisoire tiré au hasard : 12 caractères sans ambiguïté (ni 0/O, ni 1/l). */
function genererMotDePasse(): string {
  const alphabet = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789'
  const tirage = crypto.getRandomValues(new Uint32Array(12))
  return Array.from(tirage, (n) => alphabet[n % alphabet.length]).join('')
}

type ChampCompte = keyof NouveauCompte
type Erreurs = Partial<Record<ChampCompte, string>>

const VIDE: NouveauCompte = {
  identifiant: '',
  prenom: '',
  nom: '',
  courriel: '',
  profil: 'GESTIONNAIRE',
  motDePasseProvisoire: '',
}

function valider(v: NouveauCompte): Erreurs {
  const e: Erreurs = {}
  if (!/^[a-z0-9._-]{3,50}$/i.test(v.identifiant.trim()))
    e.identifiant = "L'identifiant : 3 à 50 lettres, chiffres, points ou tirets."
  if (!v.prenom.trim()) e.prenom = 'Le prénom est obligatoire.'
  if (!v.nom.trim()) e.nom = 'Le nom est obligatoire.'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.courriel.trim()))
    e.courriel = 'Le courriel est invalide.'
  if (v.motDePasseProvisoire.length < LONGUEUR_MOT_DE_PASSE)
    e.motDePasseProvisoire = `Au moins ${LONGUEUR_MOT_DE_PASSE} caractères.`
  return e
}

/** Création d'un compte (US-02) : identité, courriel, profil, mot de passe provisoire. */
function FormulaireCompte({
  onAnnuler,
  onCree,
}: {
  onAnnuler: () => void
  onCree: (c: Compte) => void
}) {
  const [v, setV] = useState<NouveauCompte>(VIDE)
  const [erreurs, setErreurs] = useState<Erreurs>({})
  const [message, setMessage] = useState<string | null>(null)
  const [envoiEnCours, setEnvoiEnCours] = useState(false)

  function modifier<K extends ChampCompte>(champ: K, valeur: NouveauCompte[K]) {
    setV((x) => ({ ...x, [champ]: valeur }))
    setErreurs((e) => ({ ...e, [champ]: undefined }))
  }

  async function soumettre(ev: FormEvent) {
    ev.preventDefault()
    const trouvees = valider(v)
    setErreurs(trouvees)
    if (Object.keys(trouvees).length > 0) {
      setMessage('La création est refusée : corrigez les champs signalés.')
      return
    }
    setMessage(null)
    setEnvoiEnCours(true)
    try {
      onCree(await creerCompte(v))
    } catch (err) {
      if (err instanceof ErreurAppel && err.statut === 409 && err.detail?.champs) {
        const champ = err.detail.champs[0] as ChampCompte
        setErreurs({ [champ]: err.detail.message })
      }
      setMessage(err instanceof Error ? err.message : 'La création a échoué.')
      setEnvoiEnCours(false)
    }
  }

  const champ = (nom: ChampCompte, libelle: string, type = 'text') => (
    <div className="ligne-champ">
      <label htmlFor={`compte-${nom}`}>{libelle}</label>
      <div>
        <input
          id={`compte-${nom}`}
          type={type}
          autoComplete={type === 'password' ? 'new-password' : 'off'}
          value={v[nom]}
          aria-invalid={Boolean(erreurs[nom])}
          aria-describedby={erreurs[nom] ? `erreur-compte-${nom}` : undefined}
          onChange={(e) => modifier(nom, e.target.value)}
        />
        {erreurs[nom] && (
          <small className="erreur-champ" id={`erreur-compte-${nom}`}>
            {erreurs[nom]}
          </small>
        )}
      </div>
    </div>
  )

  return (
    <form className="formulaire-simple carte" onSubmit={soumettre} noValidate>
      <h2>Nouveau compte</h2>
      {champ('identifiant', 'Identifiant')}
      {champ('prenom', 'Prénom')}
      {champ('nom', 'Nom')}
      {champ('courriel', 'Courriel', 'email')}
      <div className="ligne-champ">
        <label htmlFor="compte-profil">Profil</label>
        <select
          id="compte-profil"
          value={v.profil}
          onChange={(e) => modifier('profil', e.target.value as Profil)}
        >
          {PROFILS_ATTRIBUABLES.map((p) => (
            <option key={p} value={p}>
              {LIBELLES_PROFIL[p]}
            </option>
          ))}
        </select>
      </div>
      {champ('motDePasseProvisoire', 'Mot de passe provisoire', 'text')}
      <div>
        <button
          type="button"
          className="bouton-tertiaire"
          onClick={() => modifier('motDePasseProvisoire', genererMotDePasse())}
        >
          Générer un mot de passe provisoire
        </button>
        <small className="aide-champ">
          Communiquez-le à la personne ; elle le changera à sa première connexion.
        </small>
      </div>
      {message && (
        <p className="message-erreur" role="alert">
          {message}
        </p>
      )}
      <div className="actions">
        <button type="button" className="bouton-tertiaire" onClick={onAnnuler}>
          Annuler
        </button>
        <button type="submit" className="bouton" disabled={envoiEnCours}>
          Créer le compte
        </button>
      </div>
    </form>
  )
}

/** Délai d'alerte des échéances (RG-05, H-05), lu par l'écran M3 et la mise à jour nocturne. */
function ParametreDelai() {
  const [delai, setDelai] = useState('')
  const [message, setMessage] = useState<{ ok: boolean; texte: string } | null>(null)

  useEffect(() => {
    lireDelaiAlerte()
      .then((j) => setDelai(String(j)))
      .catch((e: Error) => setMessage({ ok: false, texte: e.message }))
  }, [])

  async function enregistrer(ev: FormEvent) {
    ev.preventDefault()
    try {
      const jours = await modifierDelaiAlerte(Number(delai))
      setMessage({ ok: true, texte: `Délai d'alerte enregistré : ${jours} jours.` })
    } catch (e) {
      setMessage({
        ok: false,
        texte: e instanceof Error ? e.message : "L'enregistrement a échoué.",
      })
    }
  }

  return (
    <form className="formulaire-simple carte" onSubmit={enregistrer} noValidate>
      <h2>Paramètres</h2>
      <div className="ligne-champ">
        <label htmlFor="delai-alerte">Délai d'alerte des échéances (jours)</label>
        <input
          id="delai-alerte"
          type="number"
          inputMode="numeric"
          min={DELAI_ALERTE_MIN}
          max={DELAI_ALERTE_MAX}
          value={delai}
          onChange={(e) => {
            setDelai(e.target.value)
            setMessage(null)
          }}
        />
      </div>
      <p className="aide-champ">
        Effet : une convention active passe « À renouveler » quand sa fin est à ce nombre de jours
        ou moins (RG-05). Elle apparaît alors dans les Échéances du gestionnaire.
      </p>
      {message && (
        <p
          className={message.ok ? 'message-succes' : 'message-erreur'}
          role={message.ok ? 'status' : 'alert'}
        >
          {message.texte}
        </p>
      )}
      <div className="actions">
        <button type="submit" className="bouton-secondaire">
          Enregistrer le délai
        </button>
      </div>
    </form>
  )
}
