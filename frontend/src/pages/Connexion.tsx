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
import { Alerte, Rouage } from '../composants/Icones'
import logo2ie from '../assets/logo-2ie-clair.png'
import { BoutonTheme } from '../composants/BoutonTheme'

export function Connexion() {
  const { utilisateur, sessionExpiree, connecter } = useSession()
  const naviguer = useNavigate()
  const [identifiant, setIdentifiant] = useState('')
  const [motDePasse, setMotDePasse] = useState('')
  const [erreur, setErreur] = useState<string | null>(null)
  const [enCours, setEnCours] = useState(false)
  const [voir, setVoir] = useState(false)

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
    <div className="page-connexion">
      <aside className="panneau-identite">
        <Tissage />
        <div className="identite">
          <img className="logo-2ie" src={logo2ie} alt="Logo du 2iE" />
          <p className="nom-application">ConvenTrack</p>
          <p className="role-application">Suivi des conventions et des partenariats</p>
        </div>
        <div className="etablissement">
          <p className="sigle">DCEFC</p>
          <p>2iE · Institut International d'Ingénierie de l'Eau et de l'Environnement</p>
          <p className="lieu">Ouagadougou, Burkina Faso</p>
        </div>
      </aside>

      <main className="volet-connexion">
        <BoutonTheme className="bouton-theme-connexion" />
        <form className="formulaire-connexion" onSubmit={soumettre}>
          <div>
            <h2>Connexion</h2>
            <p className="discret">Accédez à votre espace de travail.</p>
          </div>

          {sessionExpiree && !erreur && (
            <p className="bandeau-info" role="status">
              Votre session a expiré. Reconnectez-vous pour continuer.
            </p>
          )}

          {erreur && (
            <p className="message-erreur" role="alert">
              <Alerte />
              <span>
                <strong>{erreur}</strong>
                <br />
                <span className="discret">Vérifiez la saisie, puis réessayez.</span>
              </span>
            </p>
          )}

          <div className="ligne-champ">
            <label htmlFor="identifiant">Identifiant</label>
            <input
              id="identifiant"
              name="identifiant"
              autoComplete="username"
              required
              autoFocus
              aria-invalid={Boolean(erreur)}
              value={identifiant}
              onChange={(e) => setIdentifiant(e.target.value)}
            />
          </div>

          <div className="ligne-champ">
            <label htmlFor="mot-de-passe">Mot de passe</label>
            <div className="champ-mot-de-passe">
              <input
                id="mot-de-passe"
                name="mot-de-passe"
                type={voir ? 'text' : 'password'}
                autoComplete="current-password"
                required
                aria-invalid={Boolean(erreur)}
                value={motDePasse}
                onChange={(e) => setMotDePasse(e.target.value)}
              />
              <button type="button" aria-pressed={voir} onClick={() => setVoir((v) => !v)}>
                {voir ? 'Masquer' : 'Afficher'}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="bouton"
            disabled={enCours || !identifiant || !motDePasse}
          >
            {enCours && <Rouage />}
            {enCours ? 'Connexion en cours…' : 'Se connecter'}
          </button>

          <p className="aide-connexion">
            Mot de passe oublié ou compte bloqué ? Adressez-vous à l'administrateur de la DCEFC, qui
            vous fournira un mot de passe provisoire.
          </p>
        </form>
      </main>
    </div>
  )
}

/** Motif discret de bandes tissées, en filigrane du panneau d'identité. */
function Tissage() {
  return (
    <svg className="tissage" aria-hidden="true">
      <defs>
        <pattern id="tissage" width="56" height="56" patternUnits="userSpaceOnUse">
          <rect x="0" y="0" width="56" height="6" fill="#f1f5f9" />
          <rect x="0" y="14" width="56" height="2" fill="#f1f5f9" />
          <rect x="0" y="22" width="28" height="10" fill="#f1f5f9" />
          <rect x="28" y="36" width="28" height="10" fill="#f1f5f9" />
          <rect x="0" y="50" width="56" height="2" fill="#f1f5f9" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#tissage)" />
    </svg>
  )
}
