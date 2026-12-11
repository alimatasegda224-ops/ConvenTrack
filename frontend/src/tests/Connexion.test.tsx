/** Critères d'acceptation d'US-01 (et droits d'US-02, US-10) vérifiés sur l'interface. */
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import App from '../App'
import { MOT_DE_PASSE_DEMO } from './fixtures/fictives'
import { FournisseurSession } from '../session/FournisseurSession'
import { declencherSessionExpiree, simulerSessionExpiree } from './fixtures/clientMock'

function ouvrir(chemin = '/connexion') {
  render(
    <MemoryRouter initialEntries={[chemin]}>
      <FournisseurSession>
        <App />
      </FournisseurSession>
    </MemoryRouter>,
  )
}

async function seConnecter(identifiant: string, motDePasse: string) {
  const u = userEvent.setup()
  await u.type(screen.getByLabelText('Identifiant'), identifiant)
  await u.type(screen.getByLabelText('Mot de passe'), motDePasse)
  await u.click(screen.getByRole('button', { name: 'Se connecter' }))
}

function menus() {
  const nav = screen.getByRole('navigation', { name: 'Menu principal' })
  return Array.from(nav.querySelectorAll('a')).map((a) => a.textContent)
}

beforeEach(() => sessionStorage.clear())

describe('Connexion (US-01)', () => {
  it('gestionnaire : arrive sur les échéances et ne voit que ses menus', async () => {
    ouvrir()
    await seConnecter('awa', MOT_DE_PASSE_DEMO)
    expect(await screen.findByRole('heading', { name: 'Échéances' })).toBeInTheDocument()
    expect(menus()).toEqual([
      'Échéances',
      'Conventions',
      'Partenaires',
      'Engagements',
      'Indicateurs',
    ])
  })

  it('mot de passe erroné : message de refus et on reste sur la connexion', async () => {
    ouvrir()
    await seConnecter('awa', 'faux')
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Identifiant ou mot de passe incorrect',
    )
    expect(screen.queryByRole('navigation', { name: 'Menu principal' })).not.toBeInTheDocument()
  })

  it('compte désactivé : même message de refus', async () => {
    ouvrir()
    await seConnecter('ancien', MOT_DE_PASSE_DEMO)
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Identifiant ou mot de passe incorrect',
    )
  })

  it('sans connexion, une page protégée renvoie à la connexion', async () => {
    ouvrir('/conventions')
    expect(await screen.findByLabelText('Identifiant')).toBeInTheDocument()
  })

  it('responsable de suivi : ni Administration ni création de convention (US-02)', async () => {
    ouvrir()
    await seConnecter('issouf', MOT_DE_PASSE_DEMO)
    await screen.findByRole('heading', { name: 'Engagements' })
    expect(menus()).not.toContain('Administration')
    await userEvent.setup().click(screen.getByRole('link', { name: 'Conventions' }))
    await screen.findByRole('heading', { name: 'Conventions' })
    expect(screen.queryByRole('link', { name: 'Nouvelle convention' })).not.toBeInTheDocument()
  })

  it('direction : seul le menu Indicateurs, autre page refusée par adresse directe (US-10)', async () => {
    sessionStorage.setItem(
      'conventrack.utilisateur',
      JSON.stringify({
        id: 3,
        identifiant: 'mariam',
        nom: 'K',
        prenom: 'Mariam',
        profil: 'DIRECTION',
      }),
    )
    ouvrir('/conventions')
    expect(menus()).toEqual(['Indicateurs'])
    expect(screen.getByRole('alert')).toHaveTextContent('Accès refusé')
  })

  it('déconnexion : retour à la connexion', async () => {
    ouvrir()
    await seConnecter('awa', MOT_DE_PASSE_DEMO)
    await userEvent.setup().click(await screen.findByRole('button', { name: 'Se déconnecter' }))
    expect(await screen.findByLabelText('Identifiant')).toBeInTheDocument()
  })

  it('session vérifiée au démarrage : un cookie expiré renvoie à la connexion', async () => {
    sessionStorage.setItem(
      'conventrack.utilisateur',
      JSON.stringify({
        id: 1,
        identifiant: 'awa',
        nom: 'X',
        prenom: 'Awa',
        profil: 'GESTIONNAIRE',
      }),
    )
    simulerSessionExpiree(true)
    try {
      ouvrir('/conventions')
      expect(await screen.findByLabelText('Identifiant')).toBeInTheDocument()
      expect(sessionStorage.getItem('conventrack.utilisateur')).toBeNull()
    } finally {
      simulerSessionExpiree(false)
    }
  })

  it('session encore valide au démarrage : l’utilisateur reste connecté', async () => {
    sessionStorage.setItem(
      'conventrack.utilisateur',
      JSON.stringify({
        id: 1,
        identifiant: 'awa',
        nom: 'X',
        prenom: 'Awa',
        profil: 'GESTIONNAIRE',
      }),
    )
    ouvrir('/conventions')
    expect(await screen.findByRole('heading', { name: 'Conventions' })).toBeInTheDocument()
    expect(sessionStorage.getItem('conventrack.utilisateur')).not.toBeNull()
  })
  it('session expirée en cours de navigation (401) : retour à la connexion avec un message', async () => {
    ouvrir()
    await seConnecter('awa', MOT_DE_PASSE_DEMO)
    await screen.findByRole('button', { name: 'Se déconnecter' })
    act(() => declencherSessionExpiree())
    expect(await screen.findByLabelText('Identifiant')).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Votre session a expiré')
    expect(sessionStorage.getItem('conventrack.utilisateur')).toBeNull()
  })
})
