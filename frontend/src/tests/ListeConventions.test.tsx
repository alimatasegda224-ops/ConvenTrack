/** Maquette M1 : critères d'US-06, droits de lecture (ENF-02, H-08) et export (US-13). */
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import App from '../App'
import { exporterConventions } from '../api/client'
import type { Utilisateur } from '../api/types'
import { COMPTES_FICTIFS, CONVENTIONS_FICTIVES } from './fixtures/fictives'
import { FournisseurSession } from '../session/FournisseurSession'

function compte(identifiant: string): Utilisateur {
  const { id, nom, prenom, profil } = COMPTES_FICTIFS.find((c) => c.identifiant === identifiant)!
  return { id, identifiant, nom, prenom, profil }
}

/** Ouvre la liste avec un utilisateur déjà connecté. */
function ouvrirListe(identifiant: string) {
  sessionStorage.setItem('conventrack.utilisateur', JSON.stringify(compte(identifiant)))
  render(
    <MemoryRouter initialEntries={['/conventions']}>
      <FournisseurSession>
        <App />
      </FournisseurSession>
    </MemoryRouter>,
  )
}

/** Références affichées dans le tableau (lignes du corps). */
function references(): string[] {
  const corps = screen.getAllByRole('rowgroup')[1]
  return within(corps)
    .queryAllByRole('link')
    .map((a) => a.textContent ?? '')
}

/** jsdom ne fournit pas Blob.text() : lecture par FileReader. */
function lireTexte(fichier: Blob): Promise<string> {
  return new Promise((ok) => {
    const lecteur = new FileReader()
    lecteur.onload = () => ok(lecteur.result as string)
    lecteur.readAsText(fichier)
  })
}

beforeEach(() => sessionStorage.clear())

describe('Liste des conventions (M1)', () => {
  it('US-06 : type Stage et pays Burkina Faso affichent les 4 conventions, et elles seules', async () => {
    ouvrirListe('awa')
    await screen.findByText('30 conventions trouvées')
    const u = userEvent.setup()
    await u.selectOptions(screen.getByLabelText('Type'), 'Stage')
    await u.selectOptions(screen.getByLabelText('Pays'), 'Burkina Faso')
    expect(await screen.findByText('4 conventions trouvées')).toBeInTheDocument()
    expect(references().sort()).toEqual(
      ['CONV-2024-001', 'CONV-2025-021', 'CONV-2025-029', 'CONV-2026-002'].sort(),
    )
  })

  it('US-06 : un clic sur la référence ouvre la fiche', async () => {
    ouvrirListe('awa')
    await userEvent.setup().click(await screen.findByRole('link', { name: 'CONV-2024-001' }))
    expect(await screen.findByRole('heading', { name: 'Fiche convention' })).toBeInTheDocument()
  })

  it('la recherche porte aussi sur le nom du partenaire', async () => {
    ouvrirListe('awa')
    await screen.findByText('30 conventions trouvées')
    const u = userEvent.setup()
    await u.type(screen.getByLabelText('Recherche'), 'gamma')
    await u.click(screen.getByRole('button', { name: 'Rechercher' }))
    const attendues = CONVENTIONS_FICTIVES.filter((c) =>
      c.partenaires.some((p) => p.nom.includes('Gamma')),
    ).map((c) => c.reference)
    await screen.findByText(`${attendues.length} conventions trouvées`)
    expect(references().sort()).toEqual(attendues.sort())
  })

  it('20 conventions par page (ENF-03), puis la page 2', async () => {
    ouvrirListe('awa')
    await screen.findByText('30 conventions trouvées')
    expect(references()).toHaveLength(20)
    await userEvent.setup().click(screen.getByRole('button', { name: 'Page suivante' }))
    await screen.findByRole('button', { name: '2', current: 'page' })
    expect(references()).toHaveLength(10)
  })

  it('gestionnaire : voit les confidentielles avec un cadenas, peut créer et exporter', async () => {
    ouvrirListe('awa')
    await screen.findByText('30 conventions trouvées')
    expect(screen.getAllByRole('img', { name: 'Confidentielle' })).toHaveLength(
      CONVENTIONS_FICTIVES.slice(0, 20).filter((c) => c.confidentielle).length, // page 1
    )
    expect(screen.getByRole('link', { name: '+ Nouvelle convention' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Exporter (CSV)' })).toBeInTheDocument()
  })

  it('juriste : ne voit pas les confidentielles ni la création, mais peut exporter (ENF-02, US-13)', async () => {
    ouvrirListe('juriste')
    const attendu = CONVENTIONS_FICTIVES.filter((c) => !c.confidentielle).length
    expect(await screen.findByText(`${attendu} conventions trouvées`)).toBeInTheDocument()
    expect(screen.queryByRole('img', { name: 'Confidentielle' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: '+ Nouvelle convention' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Exporter (CSV)' })).toBeInTheDocument()
  })

  it('responsable de suivi : ne voit que ses conventions (H-08)', async () => {
    ouvrirListe('issouf')
    const siennes = CONVENTIONS_FICTIVES.filter((c) => c.responsableSuiviId === 2)
    expect(await screen.findByText(`${siennes.length} conventions trouvées`)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Exporter (CSV)' })).toBeInTheDocument()
    expect(references().sort()).toEqual(siennes.map((c) => c.reference).sort())
  })

  it("US-13 : l'export CSV contient la liste filtrée, toutes pages confondues", async () => {
    const fichier = await exporterConventions(
      { type: 'Stage', pays: 'Burkina Faso' },
      compte('awa'),
    )
    const lignes = (await lireTexte(fichier)).replace('\uFEFF', '').split('\r\n')
    expect(lignes[0]).toContain('"Référence";"Intitulé"')
    expect(lignes).toHaveLength(1 + 4)
  })
})
