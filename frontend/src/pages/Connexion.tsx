/**
 * Écran de connexion (US-01).
 * Critères d'acceptation (L1 v2) :
 * 1. identifiant et mot de passe corrects : arrivée sur l'accueil du profil, avec ses seuls menus ;
 * 2. mot de passe erroné : « Identifiant ou mot de passe incorrect », aucune page protégée.
 */
import { useState, type FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { ErreurAppel } from '../api/client'
import { pageAccueil } from '../session/droits'
import { useSession } from '../session/useSession'

export function Connexion() {
  const { utilisateur, connecter } = useSession()
  const naviguer = useNavigate()
  const [identifiant, setIdentifiant] = useState('')
  const [motDePasse, setMotDePasse] = useState('')
  const [erreur, setErreur] = useState<string | null>(null)
  const [enCours, setEnCours] = useState(false)

  // Déjà connecté : pas besoin de se reconnecter.
  if (utilisateur) return <Navigate to={pageAccueil(utilisateur.profil)} replace />

  async function soumettre(e: FormEvent) {
    e.preventDefault()
    setErreur(null)
    setEnCours(true)
    try {
      const u = await connecter(identifiant, motDePasse)
      naviguer(pageAccueil(u.profil), { replace: true })
    } catch (err) {
      setMotDePasse('') // on ne laisse pas un mot de passe faux dans le champ
      setErreur(
        err instanceof ErreurAppel && err.statut === 401
          ? err.message
          : 'Le serveur ne répond pas. Réessayez dans un instant.',
      )
    } finally {
      setEnCours(false)
    }
  }

  return (
    <main className="page-connexion">
      <form className="carte-connexion" onSubmit={soumettre}>
        <h1>ConvenTrack</h1>
        <p className="sous-titre">Conventions et partenariats · DCEFC</p>

        <label htmlFor="identifiant">Identifiant</label>
        <input
          id="identifiant"
          name="identifiant"
          autoComplete="username"
          required
          autoFocus
          value={identifiant}
          onChange={(e) => setIdentifiant(e.target.value)}
        />

        <label htmlFor="mot-de-passe">Mot de passe</label>
        <input
          id="mot-de-passe"
          name="mot-de-passe"
          type="password"
          autoComplete="current-password"
          required
          value={motDePasse}
          onChange={(e) => setMotDePasse(e.target.value)}
        />

        {erreur && (
          <p className="message-erreur" role="alert">
            {erreur}
          </p>
        )}

        <button type="submit" disabled={enCours || !identifiant || !motDePasse}>
          {enCours ? 'Connexion…' : 'Se connecter'}
        </button>
      </form>
    </main>
  )
}
