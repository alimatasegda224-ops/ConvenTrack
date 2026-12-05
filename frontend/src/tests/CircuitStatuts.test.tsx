/** Circuit des statuts : critères d'US-07 (RG-03, RG-04). */
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import App from '../App'
import type { Utilisateur } from '../api/types'
import { COMPTES_FICTIFS, CONVENTIONS_FICTIVES } from '../donnees/fictives'
import { FournisseurSession } from '../session/FournisseurSession'

function ouvrir(reference: string, identifiant = 'awa') {
  const { id, nom, prenom, profil } = COMPTES_FICTIFS.find((c) => c.identifiant === identifiant)!
  const u: Utilisateur = { id, identifiant, nom, prenom, profil }
  sessionStorage.setItem('conventrack.utilisateur', JSON.stringify(u))
  const c = CONVENTIONS_FICTIVES.find((x) => x.reference === reference)!
  render(
    <MemoryRouter initialEntries={[`/conventions/${c.id}`]}>
      <FournisseurSession>
        <App />
      </FournisseurSession>
    </MemoryRouter>,
  )
  return c
}

const pdf = (nom: string) => new File(['%PDF-1.4'], nom, { type: 'application/pdf' })

describe('Circuit des statuts (US-07)', () => {
  it('brouillon : seule la soumission à validation est proposée (RG-04)', async () => {
    ouvrir('CONV-2026-002')
    await screen.findByRole('heading', { name: 'Circuit de la convention' })
    const boutons = ['Soumettre à validation', /passer à Active/, 'Résilier la convention']
    expect(screen.getByRole('button', { name: boutons[0] })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: boutons[1] })).toBeNull()
    expect(screen.queryByRole('button', { name: boutons[2] })).toBeNull()
  })

  it('en validation sans PDF signé : passage à Active refusé (RG-03), accepté après dépôt', async () => {
    const c = ouvrir('CONV-2026-005')
    const u = userEvent.setup()
    await u.click(await screen.findByRole('button', { name: /passer à Active/ }))
    expect(await screen.findByRole('alert')).toHaveTextContent("Déposer d'abord le document signé")
    expect(c.statut).toBe('EN_VALIDATION')

    await u.upload(screen.getByLabelText(/parcourir/i), pdf('signee.pdf'))
    await u.click(screen.getByRole('button', { name: 'Déposer la version' }))
    await screen.findByText('signee.pdf')
    await u.click(screen.getByRole('button', { name: /passer à Active/ }))
    expect(await screen.findByRole('status')).toHaveTextContent('Statut changé : « Active »')
    expect(c.statut).toBe('ACTIVE')
  })

  it('brouillon soumis à validation', async () => {
    const c = ouvrir('CONV-2026-008')
    const u = userEvent.setup()
    await u.click(await screen.findByRole('button', { name: 'Soumettre à validation' }))
    expect(await screen.findByRole('status')).toHaveTextContent('« En validation »')
    expect(c.statut).toBe('EN_VALIDATION')
  })

  it('active : résiliation après confirmation', async () => {
    const c = CONVENTIONS_FICTIVES.find((x) => x.statut === 'ACTIVE')!
    ouvrir(c.reference)
    const u = userEvent.setup()
    await u.click(await screen.findByRole('button', { name: 'Résilier la convention' }))
    expect(c.statut).toBe('ACTIVE')
    await u.click(screen.getByRole('button', { name: 'Confirmer' }))
    expect(await screen.findByRole('status')).toHaveTextContent('« Résiliée »')
    expect(c.statut).toBe('RESILIEE')
    expect(screen.queryByRole('heading', { name: 'Circuit de la convention' })).toBeNull()
  })

  it('le juriste ne voit pas les boutons du circuit', async () => {
    ouvrir('CONV-2026-011', 'juriste')
    await screen.findByRole('heading', { name: 'Fiche convention' })
    expect(screen.queryByRole('heading', { name: 'Circuit de la convention' })).toBeNull()
  })
})
