/** Administration des comptes et consultation du journal d'audit (US-02, US-19). */
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import {
  creerUtilisateur,
  ErreurAppel,
  lireHistoriqueConvention,
  listerHistorique,
  listerProfils,
  listerUtilisateurs,
  lireParametre,
  lireStatutNotificationsCourriel,
  modifierActivationUtilisateur,
  modifierParametre,
  modifierUtilisateur,
} from '../api/client'
import type {
  EntreeHistorique,
  ModificationUtilisateur,
  NouvelUtilisateur,
  Profil,
  UtilisateurAdministration,
} from '../api/types'
import { Alerte, Coche, IconeStatut } from '../composants/Icones'
import { LIBELLES_PROFIL } from '../session/droits'
import { useSession } from '../session/useSession'

const FORMULAIRE_VIDE: NouvelUtilisateur = {
  identifiant: '',
  courriel: '',
  nom: '',
  prenom: '',
  motDePasse: '',
  profil: 'GESTIONNAIRE',
}

function messageErreur(erreur: unknown): string {
  return erreur instanceof Error ? erreur.message : "L'opération a échoué."
}

function dateFr(iso: string): string {
  return new Date(iso).toLocaleString('fr-FR')
}

export function Administration() {
  const { utilisateur: acteur } = useSession()
  const [utilisateurs, setUtilisateurs] = useState<UtilisateurAdministration[]>([])
  const [profils, setProfils] = useState<Profil[]>([])
  const [historique, setHistorique] = useState<EntreeHistorique[]>([])
  const [entite, setEntite] = useState('')
  // US-19 : historique d'une seule convention, par son numéro (réservé à l'administrateur).
  const [numeroConvention, setNumeroConvention] = useState('')
  const [erreurHistorique, setErreurHistorique] = useState<string | null>(null)
  const [delaiAlerte, setDelaiAlerte] = useState('60')
  const [smtpConfigure, setSmtpConfigure] = useState<boolean | null>(null)
  const [destinataireTestActif, setDestinataireTestActif] = useState(false)
  const [nouvelUtilisateur, setNouvelUtilisateur] = useState(FORMULAIRE_VIDE)
  const [editionId, setEditionId] = useState<number | null>(null)
  const [edition, setEdition] = useState<ModificationUtilisateur | null>(null)
  const formulaireEdition = useRef<HTMLFormElement>(null)

  // Le formulaire s'affiche sous le tableau : on l'amène à l'écran et on place le curseur dedans.
  useEffect(() => {
    if (editionId === null) return
    const formulaire = formulaireEdition.current
    formulaire?.scrollIntoView?.({ behavior: 'smooth', block: 'center' })
    formulaire?.querySelector('input')?.focus({ preventScroll: true })
  }, [editionId])
  const [erreur, setErreur] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [chargement, setChargement] = useState(true)
  const [enregistrement, setEnregistrement] = useState(false)

  const rechargerUtilisateurs = useCallback(async () => {
    const [comptes, roles] = await Promise.all([listerUtilisateurs(), listerProfils()])
    setUtilisateurs(comptes)
    setProfils(roles)
  }, [])

  const rechargerHistorique = useCallback(async () => {
    setErreurHistorique(null)
    const numero = Number(numeroConvention)
    if (entite !== 'convention' || !numeroConvention || !Number.isInteger(numero) || numero < 1) {
      setHistorique(await listerHistorique(entite || undefined))
      return
    }
    try {
      setHistorique(await lireHistoriqueConvention(numero))
    } catch (e) {
      if (!(e instanceof ErreurAppel && e.statut === 404)) throw e
      setHistorique([])
      setErreurHistorique(`Aucune convention n° ${numero}.`)
    }
  }, [entite, numeroConvention])

  const rechargerParametre = useCallback(async () => {
    const [parametre, statutCourriel] = await Promise.all([
      lireParametre('delaiAlerteJours'),
      lireStatutNotificationsCourriel(),
    ])
    setDelaiAlerte(parametre.valeur)
    setSmtpConfigure(statutCourriel.smtpConfigure)
    setDestinataireTestActif(statutCourriel.destinataireTestActif)
  }, [])

  useEffect(() => {
    Promise.all([rechargerUtilisateurs(), rechargerParametre()])
      .catch((e: unknown) => setErreur(messageErreur(e)))
      .finally(() => setChargement(false))
  }, [rechargerParametre, rechargerUtilisateurs])

  useEffect(() => {
    rechargerHistorique().catch((e: unknown) => setErreur(messageErreur(e)))
  }, [rechargerHistorique])

  async function creerCompte(e: FormEvent) {
    e.preventDefault()
    setErreur(null)
    setMessage(null)
    setEnregistrement(true)
    try {
      await creerUtilisateur(nouvelUtilisateur)
      setNouvelUtilisateur(FORMULAIRE_VIDE)
      await Promise.all([rechargerUtilisateurs(), rechargerHistorique()])
      setMessage('Le compte a été créé.')
    } catch (e) {
      setErreur(messageErreur(e))
    } finally {
      setEnregistrement(false)
    }
  }

  function commencerModification(utilisateur: UtilisateurAdministration) {
    setEditionId(utilisateur.id)
    setEdition({
      courriel: utilisateur.courriel,
      nom: utilisateur.nom,
      prenom: utilisateur.prenom,
      profil: utilisateur.profil,
    })
    setErreur(null)
  }

  async function enregistrerModification(e: FormEvent) {
    e.preventDefault()
    if (editionId === null || !edition) return
    setErreur(null)
    setMessage(null)
    setEnregistrement(true)
    try {
      await modifierUtilisateur(editionId, edition)
      setEditionId(null)
      setEdition(null)
      await Promise.all([rechargerUtilisateurs(), rechargerHistorique()])
      setMessage('Le compte a été mis à jour.')
    } catch (e) {
      setErreur(messageErreur(e))
    } finally {
      setEnregistrement(false)
    }
  }

  async function basculerActivation(utilisateur: UtilisateurAdministration) {
    setErreur(null)
    setMessage(null)
    try {
      await modifierActivationUtilisateur(utilisateur.id, !utilisateur.actif)
      await Promise.all([rechargerUtilisateurs(), rechargerHistorique()])
      setMessage(`Le compte ${utilisateur.actif ? 'a été désactivé' : 'a été activé'}.`)
    } catch (e) {
      setErreur(messageErreur(e))
    }
  }

  async function enregistrerDelai(e: FormEvent) {
    e.preventDefault()
    setErreur(null)
    setMessage(null)
    try {
      const resultat = await modifierParametre('delaiAlerteJours', delaiAlerte)
      setDelaiAlerte(resultat.valeur)
      await rechargerHistorique()
      setMessage('Le délai de rappel a été enregistré.')
    } catch (e) {
      setErreur(messageErreur(e))
    }
  }

  return (
    <section className="fiche">
      <div className="titre-page">
        <div>
          <h1>Administration</h1>
          <p className="discret">Comptes, profils, paramètres et historique de ConvenTrack.</p>
        </div>
      </div>
      {erreur && (
        <p className="message-erreur" role="alert">
          <Alerte />
          {erreur}
        </p>
      )}
      {message && (
        <p className="message-succes" role="status">
          <Coche />
          {message}
        </p>
      )}
      {chargement ? (
        <p className="chargement">Chargement de l’administration…</p>
      ) : (
        <>
          <section className="carte" aria-labelledby="titre-comptes">
            <h2 id="titre-comptes">Comptes et profils</h2>
            <form className="formulaire-administration" onSubmit={creerCompte}>
              <h3 className="pleine-largeur">Créer un compte</h3>
              <label>
                Identifiant
                <input
                  required
                  minLength={3}
                  maxLength={80}
                  value={nouvelUtilisateur.identifiant}
                  onChange={(e) =>
                    setNouvelUtilisateur({ ...nouvelUtilisateur, identifiant: e.target.value })
                  }
                />
              </label>
              <label>
                Courriel professionnel
                <input
                  required
                  type="email"
                  maxLength={120}
                  value={nouvelUtilisateur.courriel}
                  onChange={(e) =>
                    setNouvelUtilisateur({ ...nouvelUtilisateur, courriel: e.target.value })
                  }
                />
              </label>
              <label>
                Prénom
                <input
                  required
                  value={nouvelUtilisateur.prenom}
                  onChange={(e) =>
                    setNouvelUtilisateur({ ...nouvelUtilisateur, prenom: e.target.value })
                  }
                />
              </label>
              <label>
                Nom
                <input
                  required
                  value={nouvelUtilisateur.nom}
                  onChange={(e) =>
                    setNouvelUtilisateur({ ...nouvelUtilisateur, nom: e.target.value })
                  }
                />
              </label>
              <label>
                Mot de passe provisoire
                <input
                  required
                  type="password"
                  minLength={8}
                  maxLength={128}
                  autoComplete="new-password"
                  value={nouvelUtilisateur.motDePasse}
                  onChange={(e) =>
                    setNouvelUtilisateur({ ...nouvelUtilisateur, motDePasse: e.target.value })
                  }
                />
              </label>
              <label>
                Profil
                <select
                  value={nouvelUtilisateur.profil}
                  onChange={(e) =>
                    setNouvelUtilisateur({
                      ...nouvelUtilisateur,
                      profil: e.target.value as Profil,
                    })
                  }
                >
                  {profils.map((profil) => (
                    <option key={profil} value={profil}>
                      {LIBELLES_PROFIL[profil]}
                    </option>
                  ))}
                </select>
              </label>
              <div className="actions pleine-largeur">
                <button className="bouton" type="submit" disabled={enregistrement}>
                  Créer le compte
                </button>
              </div>
            </form>

            <div className="tableau-defilant">
              <table>
                <thead>
                  <tr>
                    <th>Identifiant</th>
                    <th>Nom</th>
                    <th>Courriel</th>
                    <th>Profil</th>
                    <th>État</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {utilisateurs.map((utilisateur) => (
                    <tr key={utilisateur.id}>
                      <td>{utilisateur.identifiant}</td>
                      <td>
                        {utilisateur.prenom} {utilisateur.nom}
                      </td>
                      <td>{utilisateur.courriel}</td>
                      <td>{LIBELLES_PROFIL[utilisateur.profil]}</td>
                      <td>
                        <span className={`etat-compte${utilisateur.actif ? '' : ' desactive'}`}>
                          <IconeStatut statut={utilisateur.actif ? 'ACTIVE' : 'RESILIEE'} />
                          {utilisateur.actif ? 'Actif' : 'Désactivé'}
                        </span>
                      </td>
                      <td className="actions-tableau">
                        <button
                          type="button"
                          className="bouton-tertiaire"
                          onClick={() => commencerModification(utilisateur)}
                        >
                          Modifier
                        </button>
                        <button
                          type="button"
                          className={`bouton-secondaire${utilisateur.actif ? ' bouton-desactiver' : ''}`}
                          disabled={
                            enregistrement || (utilisateur.id === acteur?.id && utilisateur.actif)
                          }
                          onClick={() => void basculerActivation(utilisateur)}
                        >
                          {utilisateur.actif ? 'Désactiver' : 'Activer'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {edition && (
              <form
                ref={formulaireEdition}
                className="formulaire-administration"
                onSubmit={enregistrerModification}
              >
                <h3 className="pleine-largeur">Modifier le compte</h3>
                <label>
                  Prénom
                  <input
                    required
                    value={edition.prenom}
                    onChange={(e) => setEdition({ ...edition, prenom: e.target.value })}
                  />
                </label>
                <label>
                  Nom
                  <input
                    required
                    value={edition.nom}
                    onChange={(e) => setEdition({ ...edition, nom: e.target.value })}
                  />
                </label>
                <label>
                  Courriel professionnel
                  <input
                    required
                    type="email"
                    value={edition.courriel}
                    onChange={(e) => setEdition({ ...edition, courriel: e.target.value })}
                  />
                </label>
                <label>
                  Profil
                  <select
                    value={edition.profil}
                    disabled={editionId === acteur?.id}
                    onChange={(e) => setEdition({ ...edition, profil: e.target.value as Profil })}
                  >
                    {profils.map((profil) => (
                      <option key={profil} value={profil}>
                        {LIBELLES_PROFIL[profil]}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="actions pleine-largeur">
                  <button className="bouton" type="submit" disabled={enregistrement}>
                    Enregistrer les modifications
                  </button>
                  <button
                    className="bouton-secondaire"
                    type="button"
                    onClick={() => {
                      setEditionId(null)
                      setEdition(null)
                    }}
                  >
                    Annuler
                  </button>
                </div>
              </form>
            )}
          </section>

          <section className="carte" aria-labelledby="titre-echeances">
            <h2 id="titre-echeances">Paramètres des échéances</h2>
            <p className="discret">
              Les courriels de rappel sont envoyés aux responsables à 60, 30 et 7 jours de
              l’échéance. Le réglage ci-dessous contrôle l’affichage des conventions « À renouveler
              ».
            </p>
            <p className="discret" role="status">
              Envoi des rappels par courriel :{' '}
              {smtpConfigure === null
                ? 'état indisponible'
                : smtpConfigure
                  ? 'configuré'
                  : 'non configuré'}
              .{destinataireTestActif && ' Le mode destinataire de test est actif.'}
            </p>
            <form className="formulaire-administration" onSubmit={enregistrerDelai}>
              <label>
                Période d’affichage « À renouveler » (jours)
                <input
                  type="number"
                  min={1}
                  max={365}
                  required
                  value={delaiAlerte}
                  onChange={(e) => setDelaiAlerte(e.target.value)}
                />
              </label>
              <button className="bouton" type="submit">
                Enregistrer le délai
              </button>
            </form>
          </section>

          <section className="carte" aria-labelledby="titre-historique">
            <h2 id="titre-historique">Historique des modifications</h2>
            <label className="filtre-historique">
              Entité
              <select value={entite} onChange={(e) => setEntite(e.target.value)}>
                <option value="">Toutes les entités</option>
                <option value="convention">Conventions</option>
                <option value="partenaire">Partenaires</option>
                <option value="utilisateur">Comptes</option>
                <option value="engagement">Engagements</option>
                <option value="activite_suivi">Activités</option>
                <option value="parametre">Paramètres</option>
                <option value="version_document">Documents</option>
              </select>
            </label>
            {entite === 'convention' && (
              <label className="filtre-historique">
                N° de la convention (vide : toutes)
                <input
                  type="number"
                  min={1}
                  inputMode="numeric"
                  value={numeroConvention}
                  onChange={(e) => setNumeroConvention(e.target.value)}
                />
              </label>
            )}
            {erreurHistorique && (
              <p className="message-erreur" role="alert">
                <Alerte />
                {erreurHistorique}
              </p>
            )}
            <div className="tableau-defilant">
              <table>
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Entité</th>
                    <th>Action</th>
                    <th>Auteur</th>
                    <th>Détails</th>
                  </tr>
                </thead>
                <tbody>
                  {historique.map((ligne) => (
                    <tr key={ligne.id}>
                      <td>{dateFr(ligne.creeLe)}</td>
                      <td>
                        {ligne.entite} #{ligne.entiteId}
                      </td>
                      <td>{ligne.action}</td>
                      <td>
                        {ligne.utilisateur
                          ? `${ligne.utilisateur.prenom} ${ligne.utilisateur.nom}`
                          : 'Système'}
                      </td>
                      <td>
                        <code>{ligne.details || '—'}</code>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {historique.length === 0 && <p>Aucune modification dans cette sélection.</p>}
            </div>
            <p className="discret">
              {entite === 'convention' && numeroConvention
                ? 'Tout le journal de cette convention est affiché.'
                : 'Les 100 entrées les plus récentes sont affichées.'}
            </p>
          </section>
        </>
      )}
    </section>
  )
}
