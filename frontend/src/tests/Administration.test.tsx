/** Administration : critère d'acceptation d'US-02 (comptes et profils) et délai d'alerte (RG-05). */
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import App from '../App'
import { FournisseurSession } from '../session/FournisseurSession'
import { modifierConfidentialite } from '../api/client'
import { CONVENTIONS_FICTIVES, MOT_DE_PASSE_DEMO, PARAMETRES_FICTIFS } from './fixtures/fictives'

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

const ligne = (identifiant: string) =>
  screen.getByRole('cell', { name: identifiant }).closest('tr')!

const menus = () =>
  Array.from(screen.getByRole('navigation', { name: 'Menu principal' }).querySelectorAll('a')).map(
    (a) => a.textContent,
  )

beforeEach(() => sessionStorage.clear())

describe('Comptes et profils (US-02)', () => {
  it('le compte créé avec le profil Responsable de suivi ne voit ni Administration ni création', async () => {
    await ouvrirAdministration()
    const u = userEvent.setup()
    const formulaire = within(
      screen.getByRole('heading', { name: 'Créer un compte' }).closest('form')!,
    )
    await u.type(formulaire.getByLabelText('Identifiant'), 'boureima')
    await u.type(formulaire.getByLabelText('Courriel professionnel'), 'boureima@example.test')
    await u.type(formulaire.getByLabelText('Prénom'), 'Boureima')
    await u.type(formulaire.getByLabelText('Nom'), 'Ilboudo (fictif)')
    await u.type(formulaire.getByLabelText('Mot de passe provisoire'), 'provisoire26')
    await u.selectOptions(formulaire.getByLabelText('Profil'), 'Responsable de suivi')
    await u.click(formulaire.getByRole('button', { name: 'Créer le compte' }))

    expect(await screen.findByText('Le compte a été créé.')).toBeInTheDocument()
    expect(ligne('boureima')).toHaveTextContent('Responsable de suivi')
    expect(ligne('boureima')).toHaveTextContent('Actif')

    // Connexion du nouveau compte (l'adaptateur de test accepte le mot de passe de démonstration)
    cleanup()
    sessionStorage.clear()
    ouvrir('/connexion')
    await seConnecter('boureima', MOT_DE_PASSE_DEMO)
    expect(await screen.findByRole('heading', { name: 'Engagements' })).toBeInTheDocument()
    expect(menus()).not.toContain('Administration')
    await u.click(screen.getByRole('link', { name: 'Conventions' }))
    await screen.findByRole('heading', { name: 'Conventions' })
    expect(screen.queryByRole('link', { name: /Nouvelle convention/ })).not.toBeInTheDocument()
  }, 15_000)

  it('un compte désactivé ne peut plus se connecter ; l’administrateur ne peut pas se désactiver', async () => {
    await ouvrirAdministration()
    const u = userEvent.setup()
    await u.click(within(ligne('juriste')).getByRole('button', { name: 'Désactiver' }))
    expect(await screen.findByText('Le compte a été désactivé.')).toBeInTheDocument()
    expect(within(ligne('admin')).getByRole('button', { name: 'Désactiver' })).toBeDisabled()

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
    const champ = screen.getByLabelText('Période d’affichage « À renouveler » (jours)')
    const avant = PARAMETRES_FICTIFS.delaiAlerteJours

    // Le navigateur bloque déjà 0 (min=1) ; on force l'envoi pour vérifier le refus côté API.
    await u.clear(champ)
    await u.type(champ, '0')
    fireEvent.submit(champ.closest('form')!)
    expect(await screen.findByRole('alert')).toHaveTextContent('entre 1 et 365')
    expect(PARAMETRES_FICTIFS.delaiAlerteJours).toBe(avant)

    await u.clear(champ)
    await u.type(champ, '90')
    await u.click(screen.getByRole('button', { name: 'Enregistrer le délai' }))
    expect(await screen.findByText('Le délai de rappel a été enregistré.')).toBeInTheDocument()
    expect(PARAMETRES_FICTIFS.delaiAlerteJours).toBe(90)
  })
})

describe('Historique d’une convention (US-19)', () => {
  it('l’administrateur lit le journal d’une seule convention par son numéro', async () => {
    const c = CONVENTIONS_FICTIVES.find((x) => !x.confidentielle)!
    await modifierConfidentialite(c.id, true)
    await modifierConfidentialite(c.id, false)
    await ouvrirAdministration()
    const u = userEvent.setup()
    await u.selectOptions(screen.getByLabelText('Entité'), 'convention')
    await u.type(screen.getByLabelText('N° de la convention (vide : toutes)'), String(c.id))
    expect(
      await screen.findByText('Tout le journal de cette convention est affiché.'),
    ).toBeInTheDocument()
    const lignes = await screen.findAllByRole('cell', { name: 'CONFIDENTIALITE_MODIFIEE' })
    expect(lignes).toHaveLength(2)
    expect(screen.getAllByRole('cell', { name: `convention #${c.id}` })).toHaveLength(2)
  })

  it('numéro inconnu : message, aucune ligne', async () => {
    await ouvrirAdministration()
    const u = userEvent.setup()
    await u.selectOptions(screen.getByLabelText('Entité'), 'convention')
    await u.type(screen.getByLabelText('N° de la convention (vide : toutes)'), '99999')
    expect(await screen.findByText('Aucune convention n° 99999.')).toBeInTheDocument()
    expect(screen.getByText('Aucune modification dans cette sélection.')).toBeInTheDocument()
  })
})
