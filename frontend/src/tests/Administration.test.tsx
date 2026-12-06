/** Administration : critère d'acceptation d'US-02 (comptes et profils) et délai d'alerte (RG-05). */
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import App from '../App'
import { COMPTES_FICTIFS, MOT_DE_PASSE_DEMO, PARAMETRES_FICTIFS } from '../donnees/fictives'
import { FournisseurSession } from '../session/FournisseurSession'

function ouvrir(chemin: string) {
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
  await u.type(await screen.findByLabelText('Identifiant'), identifiant)
  await u.type(screen.getByLabelText('Mot de passe'), motDePasse)
  await u.click(screen.getByRole('button', { name: 'Se connecter' }))
}

/** Ouvre l'administration avec le compte administrateur. */
async function ouvrirAdministration() {
  ouvrir('/connexion')
  await seConnecter('admin', MOT_DE_PASSE_DEMO)
  await screen.findByRole('heading', { name: 'Administration' })
  await screen.findByRole('cell', { name: 'awa' })
}

const menus = () =>
  Array.from(screen.getByRole('navigation', { name: 'Menu principal' }).querySelectorAll('a')).map(
    (a) => a.textContent,
  )

beforeEach(() => sessionStorage.clear())

describe('Comptes et profils (US-02)', () => {
  it('le compte créé avec le profil Responsable de suivi ne voit ni Administration ni création', async () => {
    await ouvrirAdministration()
    const u = userEvent.setup()
    await u.click(screen.getByRole('button', { name: '+ Nouveau compte' }))
    await u.type(screen.getByLabelText(/^Identifiant/), 'boureima')
    await u.type(screen.getByLabelText(/^Prénom/), 'Boureima')
    await u.type(screen.getByLabelText(/^Nom/), 'Ilboudo (fictif)')
    await u.type(screen.getByLabelText(/^Courriel/), 'boureima@fictif.2ie.test')
    await u.selectOptions(screen.getByLabelText(/^Profil/), 'Responsable de suivi')
    await u.type(screen.getByLabelText(/^Mot de passe provisoire/), 'provisoire26')
    await u.click(screen.getByRole('button', { name: 'Créer le compte' }))

    expect(
      await screen.findByText('Compte « boureima » créé avec le profil Responsable de suivi.'),
    ).toBeInTheDocument()
    const ligne = screen.getByRole('cell', { name: 'boureima' }).closest('tr')!
    expect(ligne).toHaveTextContent('Actif')

    // Connexion du nouveau compte
    cleanup()
    sessionStorage.clear()
    ouvrir('/connexion')
    await seConnecter('boureima', 'provisoire26')
    expect(await screen.findByRole('heading', { name: 'Engagements' })).toBeInTheDocument()
    expect(menus()).not.toContain('Administration')
    await u.click(screen.getByRole('link', { name: 'Conventions' }))
    await screen.findByRole('heading', { name: 'Conventions' })
    expect(screen.queryByRole('link', { name: /Nouvelle convention/ })).not.toBeInTheDocument()
  }, 15_000)

  it('identifiant déjà pris : refusé, le champ est signalé, rien n’est créé', async () => {
    await ouvrirAdministration()
    const avant = COMPTES_FICTIFS.length
    const u = userEvent.setup()
    await u.click(screen.getByRole('button', { name: '+ Nouveau compte' }))
    await u.type(screen.getByLabelText(/^Identifiant/), 'awa')
    await u.type(screen.getByLabelText(/^Prénom/), 'Autre')
    await u.type(screen.getByLabelText(/^Nom/), 'Personne (fictif)')
    await u.type(screen.getByLabelText(/^Courriel/), 'autre@fictif.2ie.test')
    await u.type(screen.getByLabelText(/^Mot de passe provisoire/), 'provisoire26')
    await u.click(screen.getByRole('button', { name: 'Créer le compte' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Cet identifiant est déjà utilisé.')
    expect(screen.getByLabelText(/^Identifiant/)).toHaveAttribute('aria-invalid', 'true')
    expect(COMPTES_FICTIFS.length).toBe(avant)
  })

  it('champs manquants ou mot de passe trop court : création refusée', async () => {
    await ouvrirAdministration()
    const u = userEvent.setup()
    await u.click(screen.getByRole('button', { name: '+ Nouveau compte' }))
    await u.type(screen.getByLabelText(/^Courriel/), 'pas-un-courriel')
    await u.type(screen.getByLabelText(/^Mot de passe provisoire/), 'court')
    await u.click(screen.getByRole('button', { name: 'Créer le compte' }))
    expect(screen.getByRole('alert')).toHaveTextContent('La création est refusée')
    for (const libelle of [/^Identifiant/, /^Prénom/, /^Nom/, /^Courriel/, /^Mot de passe/]) {
      expect(screen.getByLabelText(libelle)).toHaveAttribute('aria-invalid', 'true')
    }
  })

  it('un compte désactivé ne peut plus se connecter ; l’administrateur ne peut pas se désactiver', async () => {
    await ouvrirAdministration()
    const u = userEvent.setup()
    await u.click(screen.getByRole('button', { name: 'Désactiver juriste' }))
    await u.click(screen.getByRole('button', { name: 'Confirmer la désactivation' }))
    expect(await screen.findByText('Compte « juriste » désactivé.')).toBeInTheDocument()
    const ligneAdmin = screen.getByRole('cell', { name: 'admin' }).closest('tr')!
    expect(within(ligneAdmin).queryByRole('button')).toBeNull()

    cleanup()
    sessionStorage.clear()
    ouvrir('/connexion')
    await seConnecter('juriste', MOT_DE_PASSE_DEMO)
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Identifiant ou mot de passe incorrect',
    )
  })

  it('l’administration est refusée au gestionnaire, même par son adresse', async () => {
    ouvrir('/connexion')
    await seConnecter('awa', MOT_DE_PASSE_DEMO)
    await screen.findByRole('heading', { name: 'Échéances' })
    cleanup()
    ouvrir('/administration')
    expect(await screen.findByRole('heading', { name: 'Accès refusé' })).toBeInTheDocument()
  })
})

describe('Délai d’alerte (RG-05)', () => {
  it('modifiable par l’administrateur, valeur invalide refusée', async () => {
    await ouvrirAdministration()
    const u = userEvent.setup()
    const champ = screen.getByLabelText("Délai d'alerte des échéances (jours)")
    expect(champ).toHaveValue(60)

    await u.clear(champ)
    await u.type(champ, '0')
    await u.click(screen.getByRole('button', { name: 'Enregistrer le délai' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('entre 1 et 365')
    expect(PARAMETRES_FICTIFS.delaiAlerteJours).toBe(60)

    await u.clear(champ)
    await u.type(champ, '90')
    await u.click(screen.getByRole('button', { name: 'Enregistrer le délai' }))
    expect(await screen.findByText("Délai d'alerte enregistré : 90 jours.")).toBeInTheDocument()
    expect(PARAMETRES_FICTIFS.delaiAlerteJours).toBe(90)
  })
})
