/** Partenaires : critère d'acceptation d'US-03 (doublon) et fiche partenaire (US-16). */
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import App from '../App'
import { trouverDoublon } from '../api/client'
import type { Utilisateur } from '../api/types'
import { COMPTES_FICTIFS, CONVENTIONS_FICTIVES, PARTENAIRES_FICTIFS } from './fixtures/fictives'
import { FournisseurSession } from '../session/FournisseurSession'

function ouvrir(chemin: string, identifiant = 'awa') {
  const { id, nom, prenom, profil } = COMPTES_FICTIFS.find((c) => c.identifiant === identifiant)!
  const u: Utilisateur = { id, identifiant, nom, prenom, profil }
  sessionStorage.setItem('conventrack.utilisateur', JSON.stringify(u))
  render(
    <MemoryRouter initialEntries={[chemin]}>
      <FournisseurSession>
        <App />
      </FournisseurSession>
    </MemoryRouter>,
  )
}

/** Remplit le formulaire ; l'existant de référence est « Université Sahel-Nord (fictif) », USN, Burkina Faso. */
async function saisir(nom: string, sigle: string, pays: string) {
  const u = userEvent.setup()
  await u.type(screen.getByLabelText(/^Nom/), nom)
  if (sigle) await u.type(screen.getByLabelText(/^Sigle/), sigle)
  await u.selectOptions(screen.getByLabelText(/^Type d'organisation/), 'Université')
  await u.type(screen.getByLabelText(/^Pays/), pays)
  await u.click(screen.getByRole('button', { name: 'Enregistrer' }))
  return u
}

beforeEach(() => sessionStorage.clear())

describe('Règle de doublon (US-03)', () => {
  const existants = PARTENAIRES_FICTIFS
  it('même nom dans le même pays, sans tenir compte des accents ni de la casse', () => {
    expect(
      trouverDoublon({ nom: 'UNIVERSITE SAHEL-NORD (fictif)', pays: 'burkina faso' }, existants)
        ?.id,
    ).toBe(1)
  })
  it('même sigle dans le même pays', () => {
    expect(
      trouverDoublon({ nom: 'Autre nom', sigle: 'usn', pays: 'Burkina Faso' }, existants)?.id,
    ).toBe(1)
  })
  it('même sigle dans un autre pays : pas un doublon', () => {
    expect(
      trouverDoublon({ nom: 'Autre nom', sigle: 'USN', pays: 'Mali' }, existants),
    ).toBeUndefined()
  })
})

describe('Enregistrement d’un partenaire (US-03)', () => {
  it('doublon : « Partenaire déjà existant », lien vers la fiche, rien de créé sans confirmation', async () => {
    ouvrir('/partenaires/nouveau')
    const avant = PARTENAIRES_FICTIFS.length
    await saisir('Université Nouvelle', 'USN', 'Burkina Faso')
    const alerte = await screen.findByRole('alert')
    expect(alerte).toHaveTextContent('Partenaire déjà existant')
    expect(within(alerte).getByRole('link', { name: 'Voir sa fiche' })).toHaveAttribute(
      'href',
      '/partenaires/1',
    )
    expect(PARTENAIRES_FICTIFS.length).toBe(avant)
    expect(screen.getByRole('button', { name: 'Enregistrer' })).toBeDisabled()
  })

  it('doublon confirmé : « Créer quand même » crée la fiche', async () => {
    ouvrir('/partenaires/nouveau')
    const avant = PARTENAIRES_FICTIFS.length
    const u = await saisir('Université Sahel-Nord (fictif)', '', 'Burkina Faso')
    await u.click(await screen.findByRole('button', { name: 'Créer quand même' }))
    expect(await screen.findByText('Partenaire enregistré.')).toBeInTheDocument()
    expect(PARTENAIRES_FICTIFS.length).toBe(avant + 1)
  })

  it('sans doublon : création puis fiche du partenaire', async () => {
    ouvrir('/partenaires/nouveau')
    await saisir('Université Oméga (fictif)', 'UO', 'Ghana')
    expect(
      await screen.findByRole('heading', { name: 'Université Oméga (fictif) (UO)' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Aucune convention avec ce partenaire.')).toBeInTheDocument()
  })

  it('champs obligatoires manquants : enregistrement refusé', async () => {
    ouvrir('/partenaires/nouveau')
    await userEvent.setup().click(await screen.findByRole('button', { name: 'Enregistrer' }))
    expect(screen.getByRole('alert')).toHaveTextContent("L'enregistrement est refusé")
    expect(screen.getByLabelText(/^Nom/)).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByLabelText(/^Pays/)).toHaveAttribute('aria-invalid', 'true')
  })

  it('le formulaire est refusé au juriste, même par son adresse', async () => {
    ouvrir('/partenaires/nouveau', 'juriste')
    expect(await screen.findByRole('heading', { name: 'Accès refusé' })).toBeInTheDocument()
  })
})

describe('Liste et fiche partenaire (US-03, US-16)', () => {
  it('recherche par sigle et filtre par pays', async () => {
    ouvrir('/partenaires')
    const u = userEvent.setup()
    await screen.findByRole('link', { name: 'Institut Gamma (fictif)' })
    await u.selectOptions(screen.getByLabelText('Filtrer par pays'), 'Burkina Faso')
    const auBurkina = PARTENAIRES_FICTIFS.filter((p) => p.pays === 'Burkina Faso').length
    await screen.findByText(`${auBurkina} partenaires`)
    await u.type(screen.getByLabelText('Recherche'), 'usn')
    await u.click(screen.getByRole('button', { name: 'Rechercher' }))
    expect(await screen.findByText('1 partenaire')).toBeInTheDocument()
  })

  it('le filtre de pays reste en place quand on ouvre une fiche', async () => {
    ouvrir('/partenaires?pays=Burkina%20Faso')
    const auBurkina = PARTENAIRES_FICTIFS.filter((p) => p.pays === 'Burkina Faso')
    await screen.findByText(`${auBurkina.length} partenaires`)
    await userEvent.setup().click(screen.getAllByRole('link', { name: auBurkina[0].nom })[0])
    await screen.findByRole('heading', { name: 'Fiche partenaire' })
    expect(screen.getByText(`${auBurkina.length} partenaires`)).toBeInTheDocument()
    expect(screen.getByLabelText('Filtrer par pays')).toHaveValue('Burkina Faso')
  })

  it('la fiche liste les conventions du partenaire', async () => {
    ouvrir('/partenaires/9')
    const attendues = CONVENTIONS_FICTIVES.filter((c) => c.partenaires.some((p) => p.id === 9))
    expect(
      await screen.findByRole('heading', { name: `Conventions (${attendues.length})` }),
    ).toBeInTheDocument()
  })

  it('juriste : pas de bouton de création, et pas de convention confidentielle dans la fiche', async () => {
    ouvrir('/partenaires/4', 'juriste')
    const visibles = CONVENTIONS_FICTIVES.filter(
      (c) => !c.confidentielle && c.partenaires.some((p) => p.id === 4),
    )
    expect(
      await screen.findByRole('heading', { name: `Conventions (${visibles.length})` }),
    ).toBeInTheDocument()
    await userEvent.setup().click(screen.getByRole('link', { name: '← Partenaires' }))
    await screen.findByRole('heading', { name: 'Partenaires' })
    expect(screen.queryByRole('link', { name: '+ Nouveau partenaire' })).not.toBeInTheDocument()
  })
})
