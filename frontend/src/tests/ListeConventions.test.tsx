import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { ListeConventions } from '../pages/ListeConventions'
import { FournisseurSession } from '../session/FournisseurSession'

describe('ListeConventions (M1)', () => {
  it('affiche les conventions fictives avec leur statut', async () => {
    render(
      <MemoryRouter>
        <FournisseurSession>
          <ListeConventions />
        </FournisseurSession>
      </MemoryRouter>,
    )
    expect(await screen.findByText('CONV-2024-001')).toBeInTheDocument()
    expect(screen.getAllByText('À renouveler').length).toBeGreaterThan(0)
  })
})
