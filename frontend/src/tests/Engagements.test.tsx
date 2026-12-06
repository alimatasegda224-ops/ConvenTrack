/** Maquette M4 : critères d'US-12 (engagements, RG-09, RG-10) et US-14 (activités). */
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import App from '../App'
import type { Engagement, Utilisateur } from '../api/types'
import { COMPTES_FICTIFS, CONVENTIONS_FICTIVES, ENGAGEMENTS_FICTIFS } from '../donnees/fictives'
import { mettreAJourEngagements } from '../outils/echeances'
import { FournisseurSession } from '../session/FournisseurSession'

function ouvrir(chemin: string, identifiant = 'issouf') {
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

/** La tuile d'un engagement, retrouvée par sa description. */
const tuile = (texte: RegExp) => screen.getByText(texte, { selector: 'strong' }).closest('li')!

beforeEach(() => {
  sessionStorage.clear()
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 11, 4, 10, 0))
})
afterEach(() => vi.useRealTimers())

describe('mettreAJourEngagements (RG-10)', () => {
  const engagement = (echeance: string, statut: Engagement['statut']): Engagement => ({
    id: 1,
    conventionId: 1,
    partieConcernee: '2iE',
    description: 'Test',
    echeance,
    statut,
  })
  it('échéance dépassée sans réalisation : « En retard »', () => {
    const e = engagement('2026-12-03', 'A_REALISER')
    mettreAJourEngagements([e], '2026-12-04')
    expect(e.statut).toBe('EN_RETARD')
  })
  it('échéance du jour : encore « À réaliser » ; réalisé : ne bouge plus', () => {
    const aujourdhui = engagement('2026-12-04', 'A_REALISER')
    const realise = engagement('2026-01-01', 'REALISE')
    mettreAJourEngagements([aujourdhui, realise], '2026-12-04')
    expect(aujourdhui.statut).toBe('A_REALISER')
    expect(realise.statut).toBe('REALISE')
  })
})

describe('Mes conventions (US-12, RG-09)', () => {
  it('Issouf ne voit que ses conventions en cours, et ses engagements en retard', async () => {
    ouvrir('/engagements')
    const attendues = CONVENTIONS_FICTIVES.filter(
      (c) => c.responsableSuiviId === 2 && ['ACTIVE', 'A_RENOUVELER'].includes(c.statut),
    )
    expect(await screen.findByText('1 engagement en retard')).toBeInTheDocument()
    expect(screen.getAllByRole('listitem')).toHaveLength(attendues.length)
    expect(screen.queryByText('CONV-2023-007')).toBeNull() // convention de Fatou
    const ligne = screen.getByText('CONV-2023-014').closest('li')!
    expect(within(ligne).getByText('1 en retard')).toBeInTheDocument()
  })

  it('la convention d’un autre responsable est refusée, même par son adresse', async () => {
    ouvrir('/engagements/10')
    expect(await screen.findByRole('alert')).toHaveTextContent("n'est pas sous votre suivi")
  })

  it('l’écran est refusé au juriste', async () => {
    ouvrir('/engagements', 'juriste')
    expect(await screen.findByRole('heading', { name: 'Accès refusé' })).toBeInTheDocument()
  })
})

describe('Engagements d’une convention (US-12)', () => {
  it('statut de chaque engagement, comme sur la maquette M4', async () => {
    ouvrir('/engagements/10', 'fatou')
    await screen.findByText(/Accueillir 2 doctorants/)
    expect(within(tuile(/Accueillir 2 doctorants/)).getByText('À réaliser')).toBeTruthy()
    expect(within(tuile(/Remettre le rapport annuel/)).getByText('En retard')).toBeTruthy()
    const realise = tuile(/Organiser le séminaire/)
    expect(within(realise).getByText('Réalisé')).toBeTruthy()
    expect(within(realise).queryByRole('button')).toBeNull()
  })

  it('un engagement dont l’échéance est passée apparaît « En retard » (RG-10)', async () => {
    ouvrir('/engagements/2')
    await screen.findByText(/Envoyer la liste des enseignants/)
    expect(within(tuile(/Envoyer la liste des enseignants/)).getByText('En retard')).toBeTruthy()
  })

  it('ajout : refusé sans description ni échéance, puis ajouté « À réaliser »', async () => {
    ouvrir('/engagements/2')
    const u = userEvent.setup()
    await u.click(await screen.findByRole('button', { name: '+ Ajouter un engagement' }))
    await u.click(screen.getByRole('button', { name: 'Ajouter' }))
    expect(screen.getByRole('alert')).toHaveTextContent("La description et l'échéance")

    await u.selectOptions(
      screen.getByLabelText(/^Partie qui s'engage/),
      'Institut Polytechnique Atlantique (fictif)',
    )
    await u.type(screen.getByLabelText(/^Description/), 'Co-encadrer un mémoire')
    await u.type(screen.getByLabelText(/^Échéance/), '2027-06-30')
    await u.click(screen.getByRole('button', { name: 'Ajouter' }))

    expect(await screen.findByText('Engagement ajouté.')).toBeInTheDocument()
    const nouvelle = tuile(/Co-encadrer un mémoire/)
    expect(nouvelle).toHaveTextContent('Institut Polytechnique Atlantique (fictif) : Co-encadrer')
    expect(within(nouvelle).getByText('échéance 30/06/2027')).toBeTruthy()
    expect(within(nouvelle).getByText('À réaliser')).toBeTruthy()
  })

  it('« Marquer réalisé » fait passer l’engagement en retard à « Réalisé »', async () => {
    ouvrir('/engagements/2')
    const u = userEvent.setup()
    await u.click(
      await screen.findByRole('button', {
        name: 'Marquer réalisé : Envoyer la liste des enseignants retenus',
      }),
    )
    const t = tuile(/Envoyer la liste des enseignants/)
    expect(await within(t).findByText('Réalisé')).toBeTruthy()
    expect(within(t).queryByRole('button')).toBeNull()
  })
})

describe('« Réalisé » coché par erreur', () => {
  it('« Annuler » remet l’engagement tel quel, sans rien envoyer', async () => {
    ouvrir('/engagements/10', 'fatou')
    const u = userEvent.setup()
    await u.click(
      await screen.findByRole('button', { name: /^Marquer réalisé : Accueillir 2 doctorants/ }),
    )
    expect(await within(tuile(/Accueillir 2 doctorants/)).findByText('Réalisé')).toBeTruthy()
    await u.click(screen.getByRole('button', { name: 'Annuler' }))

    const t = tuile(/Accueillir 2 doctorants/)
    expect(within(t).getByText('À réaliser')).toBeTruthy()
    expect(within(t).getByRole('button', { name: /^Marquer réalisé/ })).toBeTruthy()
    const e = ENGAGEMENTS_FICTIFS.find((x) => x.description.startsWith('Accueillir 2 doctorants'))
    expect(e?.statut).toBe('A_REALISER')
  })
})

describe('Activités réalisées (US-14)', () => {
  it('liste et enregistrement d’une activité avec son nombre de bénéficiaires', async () => {
    ouvrir('/engagements/10', 'fatou')
    const u = userEvent.setup()
    await u.click(await screen.findByRole('button', { name: /Activités réalisées \(2\)/ }))
    expect(screen.getByText(/Séminaire annuel/)).toBeInTheDocument()

    await u.click(screen.getByRole('button', { name: '+ Enregistrer une activité réalisée' }))
    await u.selectOptions(screen.getByLabelText(/^Type/), 'Stage')
    await u.type(screen.getByLabelText(/^Description/), 'Stage de terrain')
    await u.type(screen.getByLabelText(/^Nombre de bénéficiaires/), '3')
    await u.click(screen.getByRole('button', { name: "Enregistrer l'activité" }))

    expect(await screen.findByText('Activité enregistrée.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Activités réalisées \(3\)/ })).toBeTruthy()
    expect(tuile(/Stage : Stage de terrain/)).toHaveTextContent('le 04/12/2026 · 3 bénéficiaires')
  })

  it('une activité réalisée ne peut pas être datée dans le futur', async () => {
    ouvrir('/engagements/10', 'fatou')
    const u = userEvent.setup()
    await u.click(
      await screen.findByRole('button', { name: '+ Enregistrer une activité réalisée' }),
    )
    const date = screen.getByLabelText(/^Date de réalisation/)
    await u.clear(date)
    await u.type(date, '2027-01-15')
    await u.type(screen.getByLabelText(/^Nombre de bénéficiaires/), '5')
    await u.click(screen.getByRole('button', { name: "Enregistrer l'activité" }))
    expect(await screen.findByRole('alert')).toHaveTextContent('date future')
  })
})
