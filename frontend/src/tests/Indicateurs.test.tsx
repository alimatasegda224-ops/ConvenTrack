/** Maquette M5 : critère d'acceptation d'US-10 (Direction, lecture seule). */
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import App from '../App'
import type { Convention, Utilisateur } from '../api/types'
import { COMPTES_FICTIFS, CONVENTIONS_FICTIVES, PARTENAIRES_FICTIFS } from './fixtures/fictives'
import { calculerIndicateurs } from '../outils/indicateurs'
import { FournisseurSession } from '../session/FournisseurSession'

function ouvrir(chemin: string, identifiant = 'mariam') {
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

beforeEach(() => {
  sessionStorage.clear()
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 11, 4, 10, 0))
})
afterEach(() => vi.useRealTimers())

describe('calculerIndicateurs (US-10)', () => {
  const [burkina, senegal] = [PARTENAIRES_FICTIFS[0], PARTENAIRES_FICTIFS[2]]
  const c = (statut: Convention['statut'], type: string, partenaires = [burkina]): Convention => ({
    id: 1,
    reference: 'R',
    intitule: 'I',
    type,
    dateEffet: '2025-01-01',
    dateFin: '2028-01-01',
    taciteReconduction: false,
    statut,
    confidentielle: false,
    partenaires,
    responsableSuiviId: 2,
  })

  it('compte par statut, et par type et pays parmi les conventions en vigueur seulement', () => {
    const ind = calculerIndicateurs(
      [
        c('ACTIVE', 'Stage'),
        c('A_RENOUVELER', 'Stage', [burkina, senegal]),
        c('EXPIREE', 'Recherche'),
        c('BROUILLON', 'Mobilité'),
      ],
      10,
      '2026-12-04',
    )
    expect(ind.parStatut).toMatchObject({ ACTIVE: 1, A_RENOUVELER: 1, EXPIREE: 1, BROUILLON: 1 })
    expect(ind.parType).toEqual([{ libelle: 'Stage', nombre: 2 }])
    expect(ind.parPays).toEqual([
      { libelle: 'Burkina Faso', nombre: 2 },
      { libelle: 'Sénégal', nombre: 1 },
    ])
  })

  it('une convention avec deux partenaires du même pays compte une seule fois', () => {
    const ind = calculerIndicateurs(
      [c('ACTIVE', 'Stage', [burkina, PARTENAIRES_FICTIFS[1]])],
      10,
      '2026-12-04',
    )
    expect(ind.parPays).toEqual([{ libelle: 'Burkina Faso', nombre: 1 }])
  })
})

describe('Tableau de bord de la Direction (US-10)', () => {
  it('Mariam voit les comptages par statut, type et pays, confidentielles comprises', async () => {
    ouvrir('/indicateurs')
    expect(
      await screen.findByRole('heading', { name: 'Indicateurs des partenariats' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Lecture seule · données au 04/12/2026')).toBeInTheDocument()

    const statuts = screen.getByRole('table', { name: 'Conventions par statut' })
    const total = within(statuts).getByRole('row', { name: /Total/ })
    expect(total).toHaveTextContent(String(CONVENTIONS_FICTIVES.length))

    const actives = CONVENTIONS_FICTIVES.filter((c) => c.statut === 'ACTIVE').length
    const cle = within(screen.getByRole('list', { name: 'Chiffres clés' }))
    expect(cle.getByText('conventions actives').previousSibling).toHaveTextContent(String(actives))

    const enVigueur = CONVENTIONS_FICTIVES.filter((c) =>
      ['ACTIVE', 'A_RENOUVELER'].includes(c.statut),
    )
    const stages = enVigueur.filter((c) => c.type === 'Stage').length
    const types = within(screen.getByRole('list', { name: 'Conventions en vigueur par type' }))
    expect(types.getByText('Stage').parentElement).toHaveTextContent(`Stage${stages}`)

    const pays = screen.getByRole('table', { name: 'Conventions en vigueur par pays' })
    expect(within(pays).getByRole('row', { name: /Burkina Faso/ })).toBeInTheDocument()

    const confidentielles = CONVENTIONS_FICTIVES.filter((c) => c.confidentielle).length
    expect(screen.getByText(/« En vigueur »/)).toHaveTextContent(
      `Conventions confidentielles : ${confidentielles}, comptées mais non détaillées`,
    )
  })

  it('lecture seule : aucun bouton ni lien vers une convention', async () => {
    ouvrir('/indicateurs')
    const page = (await screen.findByRole('heading', { name: 'Indicateurs des partenariats' }))
      .parentElement!
    expect(within(page).queryAllByRole('button')).toHaveLength(0)
    expect(within(page).queryAllByRole('link')).toHaveLength(0)
  })

  it('une modification tentée par adresse directe est refusée', async () => {
    ouvrir('/conventions/1')
    expect(await screen.findByRole('heading', { name: 'Accès refusé' })).toBeInTheDocument()
  })

  it('le gestionnaire ouvre aussi les indicateurs', async () => {
    ouvrir('/indicateurs', 'awa')
    expect(
      await screen.findByRole('heading', { name: 'Indicateurs des partenariats' }),
    ).toBeInTheDocument()
  })
})
