/** Maquette M3 : critères d'acceptation d'US-08 (échéances) et US-15 (renouvellement). */
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import App from '../App'
import type { Convention, Utilisateur } from '../api/types'
import { COMPTES_FICTIFS, CONVENTIONS_FICTIVES } from './fixtures/fictives'
import { joursEntre, moisEntre } from '../outils/dates'
import { mettreAJourStatuts } from '../outils/echeances'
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

/** Convention minimale pour tester la règle. */
function convention(dateEffet: string, dateFin: string, taciteReconduction = false): Convention {
  return {
    id: 1,
    reference: 'CONV-TEST',
    intitule: 'Test',
    type: 'Stage',
    dateEffet,
    dateFin,
    taciteReconduction,
    statut: 'ACTIVE',
    confidentielle: false,
    partenaires: [],
    responsableSuiviId: 2,
  }
}

const pdf = () => new File(['%PDF-1.7'], 'renouvellement_signe.pdf', { type: 'application/pdf' })

beforeEach(() => {
  sessionStorage.clear()
  // seule la date est figée : les minuteries restent réelles pour Testing Library
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 11, 4, 10, 0))
})
afterEach(() => vi.useRealTimers())

describe('mettreAJourStatuts (RG-05, RG-06), scénarios du L1 au 02/12/2026', () => {
  it('fin le 31/01/2027, délai 60 jours : « À renouveler », 60 jours restants (US-08)', () => {
    const c = convention('2024-02-01', '2027-01-31')
    mettreAJourStatuts([c], '2026-12-02', 60)
    expect(c.statut).toBe('A_RENOUVELER')
    expect(joursEntre('2026-12-02', c.dateFin)).toBe(60)
  })

  it('fin à 61 jours : reste « Active »', () => {
    const c = convention('2024-02-02', '2027-02-01')
    mettreAJourStatuts([c], '2026-12-02', 60)
    expect(c.statut).toBe('ACTIVE')
  })

  it('terminée le 30/11/2026 sans tacite reconduction : « Expirée »', () => {
    const c = convention('2023-12-01', '2026-11-30')
    mettreAJourStatuts([c], '2026-12-02', 60)
    expect(c.statut).toBe('EXPIREE')
  })

  it('terminée le 30/11/2026 avec tacite reconduction : prolongée de sa durée (36 mois)', () => {
    const c = convention('2023-12-01', '2026-11-30', true)
    mettreAJourStatuts([c], '2026-12-02', 60)
    expect(c.dateFin).toBe('2029-11-30')
    expect(c.statut).toBe('ACTIVE')
  })

  it('un brouillon ne change pas de statut', () => {
    const c = { ...convention('2023-12-01', '2026-11-30'), statut: 'BROUILLON' as const }
    mettreAJourStatuts([c], '2026-12-02', 60)
    expect(c.statut).toBe('BROUILLON')
  })

  it('durée initiale : 15/01/2024 → 14/01/2027 = 36 mois', () => {
    expect(moisEntre('2024-01-15', '2027-01-14')).toBe(36)
  })
})

describe('Écran des échéances (US-08), le 04/12/2026', () => {
  it('affiche la mise à jour, le délai et les conventions à renouveler avec les jours restants', async () => {
    ouvrir('/echeances')
    expect(await screen.findByText(/Statuts mis à jour le 04\/12\/2026 à 02h00/)).toHaveTextContent(
      'période « À renouveler » : 60 jours',
    )
    const attendues = CONVENTIONS_FICTIVES.filter((c) => c.statut === 'A_RENOUVELER')
    expect(screen.getByRole('tab', { name: `À renouveler (${attendues.length})` })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    const ligne = screen.getByRole('link', { name: 'CONV-2024-031' }).closest('li')!
    expect(within(ligne).getByText('31/01/2027')).toBeInTheDocument()
    expect(within(ligne).getByText('58 jours restants')).toBeInTheDocument()
  })

  it('l’onglet « Expirées » liste les conventions expirées, sans bouton de renouvellement', async () => {
    ouvrir('/echeances')
    const u = userEvent.setup()
    const expirees = CONVENTIONS_FICTIVES.filter((c) => c.statut === 'EXPIREE')
    await u.click(await screen.findByRole('tab', { name: `Expirées (${expirees.length})` }))
    const ligne = screen.getByRole('link', { name: 'CONV-2022-019' }).closest('li')!
    expect(within(ligne).getByText('depuis 80 jours')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^Renouveler/ })).toBeNull()
  })

  it('un clic sur une ligne affiche son détail à droite', async () => {
    ouvrir('/echeances')
    const c = CONVENTIONS_FICTIVES.find((x) => x.reference === 'CONV-2024-031')!
    await userEvent.setup().click(await screen.findByRole('button', { name: c.intitule }))
    expect(screen.getByRole('heading', { name: 'Renouvellement de CONV-2024-031' })).toBeTruthy()
  })

  it('l’écran est refusé au juriste', async () => {
    ouvrir('/echeances', 'juriste')
    expect(await screen.findByRole('heading', { name: 'Accès refusé' })).toBeInTheDocument()
  })
})

describe('Renouvellement depuis les échéances (US-15)', () => {
  it('refusé si la nouvelle fin n’est pas après la fin actuelle (RG-07), ou sans PDF', async () => {
    ouvrir('/echeances')
    const u = userEvent.setup()
    await u.click(await screen.findByRole('button', { name: 'Renouveler CONV-2024-001' }))
    const date = screen.getByLabelText(/^Nouvelle date de fin/)
    await u.clear(date)
    await u.type(date, '2026-12-31')
    await u.click(screen.getByRole('button', { name: 'Enregistrer le renouvellement' }))
    expect(screen.getByRole('alert')).toHaveTextContent('postérieure au 14/01/2027 (RG-07)')

    await u.clear(date)
    await u.type(date, '2030-01-14')
    await u.click(screen.getByRole('button', { name: 'Enregistrer le renouvellement' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Joignez le PDF signé')
    expect(CONVENTIONS_FICTIVES.find((c) => c.reference === 'CONV-2024-001')?.dateFin).toBe(
      '2027-01-14',
    )
  })

  it('fin proposée à + durée initiale ; une fois enregistrée, la convention redevient active', async () => {
    ouvrir('/echeances')
    const u = userEvent.setup()
    await u.click(await screen.findByRole('button', { name: 'Renouveler CONV-2024-031' }))
    expect(screen.getByRole('heading', { name: 'Renouvellement de CONV-2024-031' })).toBeTruthy()
    expect(screen.getByLabelText(/^Nouvelle date de fin/)).toHaveValue('2030-01-31')
    await u.upload(screen.getByLabelText('Fichier PDF'), pdf())
    await u.click(screen.getByRole('button', { name: 'Enregistrer le renouvellement' }))

    expect(
      await screen.findByText(
        "Renouvellement enregistré : CONV-2024-031 est active jusqu'au 31/01/2030.",
      ),
    ).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'CONV-2024-031' })).toBeNull()
    const c = CONVENTIONS_FICTIVES.find((x) => x.reference === 'CONV-2024-031')!
    expect(c.statut).toBe('ACTIVE')
    expect(c.dateFin).toBe('2030-01-31')
  })
})
