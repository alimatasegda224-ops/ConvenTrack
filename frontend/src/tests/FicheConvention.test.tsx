/** Maquette M2 : critères d'acceptation d'US-04, US-05 et US-09 (L1 v2). */
import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import App from '../App'
import type { Utilisateur } from '../api/types'
import { COMPTES_FICTIFS, CONVENTIONS_FICTIVES } from './fixtures/fictives'
import { ajouterMois } from '../outils/dates'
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

const pdf = (nom = 'convention_universite_alpha.pdf') =>
  new File(['%PDF-1.7 contenu fictif'], nom, { type: 'application/pdf' })

/** Les champs date se remplissent au format AAAA-MM-JJ. */
function saisirDate(libelle: RegExp, valeur: string) {
  fireEvent.change(screen.getByLabelText(libelle), { target: { value: valeur } })
}

/** Remplit tous les champs obligatoires, sauf ceux passés dans « sauf ». */
async function remplir(sauf: string[] = []) {
  const u = userEvent.setup()
  await screen.findByRole('option', { name: 'Université Alpha (fictif)' })
  await screen.findByRole('option', { name: /Issouf/ })
  if (!sauf.includes('reference'))
    await u.type(screen.getByLabelText(/^Référence/), 'CONV-2027-001')
  await u.type(screen.getByLabelText(/^Intitulé/), "Mobilité d'étudiants en master")
  await u.selectOptions(screen.getByLabelText('Ajouter un partenaire'), 'Université Alpha (fictif)')
  await u.selectOptions(screen.getByLabelText(/^Type/), 'Mobilité')
  if (!sauf.includes('responsable')) {
    await u.selectOptions(
      screen.getByLabelText(/^Responsable de suivi/),
      'Issouf Sawadogo (fictif)',
    )
  }
  saisirDate(/^Date d'effet/, '2027-01-15')
  if (!sauf.includes('duree')) await u.type(screen.getByLabelText(/^Durée/), '36')
  return u
}

beforeEach(() => sessionStorage.clear())

describe('calculerDateFin (RG-02)', () => {
  it('15/01/2027 + 36 mois = 15/01/2030 (critère d’US-04)', () => {
    expect(ajouterMois('2027-01-15', 36)).toBe('2030-01-15')
  })
  it('31 janvier + 1 mois = dernier jour de février', () => {
    expect(ajouterMois('2027-01-31', 1)).toBe('2027-02-28')
  })
})

describe('Création d’une convention (US-04)', () => {
  it('refusée sans responsable de suivi, le champ en erreur est signalé (RG-01)', async () => {
    ouvrir('/conventions/nouvelle')
    const u = await remplir(['responsable'])
    await u.click(screen.getByRole('button', { name: 'Enregistrer en brouillon' }))
    expect(screen.getByRole('alert')).toHaveTextContent("L'enregistrement est refusé")
    expect(screen.getByLabelText(/^Responsable de suivi/)).toHaveAttribute('aria-invalid', 'true')
    expect(
      screen.getByText(/responsable de suivi est obligatoire/, { selector: '.erreur-champ' }),
    ).toBeInTheDocument()
  })

  it("refusée avec une date de fin antérieure à la date d'effet (RG-02)", async () => {
    ouvrir('/conventions/nouvelle')
    const u = await remplir(['duree'])
    saisirDate(/^Date de fin/, '2026-12-31')
    await u.click(screen.getByRole('button', { name: 'Enregistrer en brouillon' }))
    expect(
      screen.getByText(/date de fin doit être postérieure/, { selector: '.erreur-champ' }),
    ).toBeInTheDocument()
  })

  it('créée au statut Brouillon avec une fin calculée au 15/01/2030', async () => {
    ouvrir('/conventions/nouvelle')
    const u = await remplir()
    expect(screen.getByLabelText(/^Date de fin/)).toHaveTextContent('15/01/2030 (calculée)')
    await u.click(screen.getByRole('button', { name: 'Enregistrer en brouillon' }))
    expect(await screen.findByRole('heading', { name: 'Fiche convention' })).toBeInTheDocument()
    expect(screen.getByText(/Convention créée au statut « Brouillon »/)).toBeInTheDocument()
    expect(screen.getByText('15/01/2030')).toBeInTheDocument()
    expect(CONVENTIONS_FICTIVES.find((c) => c.reference === 'CONV-2027-001')?.statut).toBe(
      'BROUILLON',
    )
  })

  it('le formulaire de création est refusé à un autre profil, même par son adresse', async () => {
    ouvrir('/conventions/nouvelle', 'juriste')
    expect(await screen.findByRole('heading', { name: 'Accès refusé' })).toBeInTheDocument()
  })
})

describe('Préremplissage par l’IA (US-09)', () => {
  it('propose les champs (encadrés en pointillés), modifiables, sans rien enregistrer (RG-11)', async () => {
    ouvrir('/conventions/nouvelle')
    const avant = CONVENTIONS_FICTIVES.length
    const u = userEvent.setup()
    await screen.findByRole('option', { name: 'Université Alpha (fictif)' })
    await u.upload(screen.getByLabelText('Fichier PDF'), pdf())
    await u.click(screen.getByRole('button', { name: 'Préremplir depuis le PDF' }))

    expect(await screen.findByLabelText(/^Date de signature/)).toHaveValue('2026-03-12')
    expect(screen.getByLabelText(/^Date d'effet/)).toHaveValue('2026-04-01')
    expect(screen.getByLabelText(/^Durée/)).toHaveValue(36)
    expect(screen.getByLabelText(/^Date de fin/)).toHaveTextContent('01/04/2029 (calculée)')
    expect(screen.getByText('Université Alpha (fictif)', { selector: '.pastille' })).toBeTruthy()
    expect(screen.getAllByText(/proposé par l'IA/).length).toBeGreaterThanOrEqual(5)
    // Champs que seul le modèle local propose (intitulé, type, tacite, responsable).
    expect(screen.getByLabelText(/^Intitulé/)).toHaveValue("Convention d'échange d'étudiants")
    expect(screen.getByLabelText(/^Type/)).toHaveValue('Mobilité')
    expect(screen.getByRole('checkbox', { name: /Tacite reconduction/ })).toBeChecked()
    const responsable = screen.getByLabelText(/^Responsable de suivi/) as HTMLSelectElement
    expect(responsable.selectedOptions[0]).toHaveTextContent(/Issouf Sawadogo/)
    expect(CONVENTIONS_FICTIVES.length).toBe(avant)

    // Corriger un champ retire sa marque « proposé par l'IA ».
    const duree = screen.getByLabelText(/^Durée/)
    await u.clear(duree)
    await u.type(duree, '24')
    expect(duree.closest('.ligne-champ')).not.toHaveClass('propose-ia')
    expect(screen.getByLabelText(/^Date de fin/)).toHaveTextContent('01/04/2028 (calculée)')
  })

  it('composant PDF arrêté (503) : message distinct du PDF illisible, saisie manuelle possible', async () => {
    ouvrir('/conventions/nouvelle')
    const u = userEvent.setup()
    await u.upload(screen.getByLabelText('Fichier PDF'), pdf('convention_panne.pdf'))
    await u.click(screen.getByRole('button', { name: 'Préremplir depuis le PDF' }))
    const message = await screen.findByText(/Le composant PDF local est indisponible\./)
    expect(message).toHaveTextContent('Saisissez les champs vous-même, ou réessayez plus tard.')
    expect(screen.queryByText('Texte non lisible : saisie manuelle')).not.toBeInTheDocument()
    expect(screen.getByLabelText(/^Intitulé/)).toBeEnabled()
    expect(screen.queryByText(/proposé par l'IA/)).not.toBeInTheDocument()
  })

  it('PDF scanné : « Texte non lisible : saisie manuelle » et formulaire vide', async () => {
    ouvrir('/conventions/nouvelle')
    const u = userEvent.setup()
    await u.upload(screen.getByLabelText('Fichier PDF'), pdf('scan_convention.pdf'))
    await u.click(screen.getByRole('button', { name: 'Préremplir depuis le PDF' }))
    expect(await screen.findByText('Texte non lisible : saisie manuelle')).toBeInTheDocument()
    expect(screen.getByLabelText(/^Date d'effet/)).toHaveValue('')
    expect(screen.queryByText(/proposé par l'IA/)).not.toBeInTheDocument()
  })
})

describe('Documents PDF (US-05)', () => {
  it('un fichier non PDF est refusé', async () => {
    ouvrir('/conventions/nouvelle')
    const u = userEvent.setup({ applyAccept: false })
    const docx = new File(['x'], 'convention.docx', {
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    })
    await u.upload(screen.getByLabelText('Fichier PDF'), docx)
    expect(screen.getByRole('alert')).toHaveTextContent('Seuls les fichiers PDF sont acceptés.')
    expect(screen.getByRole('button', { name: 'Préremplir depuis le PDF' })).toBeDisabled()
  })

  it('la version 2 devient la référence, la version 1 est conservée (RG-08)', async () => {
    ouvrir('/conventions/1')
    const u = userEvent.setup()
    expect(await screen.findByText('CONV-2024-001_signee.pdf')).toBeInTheDocument()
    await u.upload(screen.getByLabelText('Fichier PDF'), pdf('CONV-2024-001_v2.pdf'))
    await u.click(screen.getByRole('button', { name: 'Déposer la version' }))
    await u.click(await screen.findByRole('button', { name: 'Désigner comme référence (v2)' }))

    const lignes = await screen.findAllByRole('row')
    const v1 = lignes.find((l) => within(l).queryByText('CONV-2024-001_signee.pdf'))!
    const v2 = lignes.find((l) => within(l).queryByText('CONV-2024-001_v2.pdf'))!
    expect(await within(v2).findByText('Version de référence')).toBeInTheDocument()
    expect(within(v1).getByRole('button', { name: 'Désigner comme référence (v1)' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: /Supprimer/ })).not.toBeInTheDocument()
  })

  it('chaque version déposée s’ouvre par un lien de téléchargement', async () => {
    ouvrir('/conventions/1', 'juriste')
    const lien = await screen.findByRole('link', { name: /CONV-2024-001_signee\.pdf/ })
    expect(lien).toHaveAttribute('href', '/api/conventions/1/documents/1')
    expect(lien).toHaveAttribute('download', 'CONV-2024-001_signee.pdf')
  })

  it('le bandeau « Convention créée » disparaît après la première action sur la fiche', async () => {
    ouvrir('/conventions/nouvelle')
    const u = await remplir(['reference'])
    await u.type(screen.getByLabelText(/^Référence/), 'CONV-2027-002')
    await u.click(screen.getByRole('button', { name: 'Enregistrer en brouillon' }))
    expect(await screen.findByText(/Convention créée au statut « Brouillon »/)).toBeInTheDocument()
    await u.upload(screen.getByLabelText('Fichier PDF'), pdf('CONV-2027-002_signee.pdf'))
    await u.click(screen.getByRole('button', { name: 'Déposer la version' }))
    expect(await screen.findByText('CONV-2027-002_signee.pdf')).toBeInTheDocument()
    expect(screen.queryByText(/Convention créée au statut « Brouillon »/)).not.toBeInTheDocument()
  })
})

describe('Confidentialité (gestionnaire)', () => {
  it('rendre confidentielle demande une confirmation, puis le cadenas apparaît', async () => {
    const c = CONVENTIONS_FICTIVES.find((x) => !x.confidentielle)!
    ouvrir(`/conventions/${c.id}`)
    const u = userEvent.setup()
    await u.click(await screen.findByRole('button', { name: 'Rendre confidentielle' }))
    expect(screen.getByText(/restera comptée dans les indicateurs/)).toBeInTheDocument()
    expect(c.confidentielle).toBe(false) // rien n'est envoyé avant la confirmation

    await u.click(screen.getByRole('button', { name: 'Confirmer' }))
    expect(await screen.findByText('Convention marquée confidentielle.')).toBeInTheDocument()
    expect(c.confidentielle).toBe(true)
    expect(screen.getByRole('img', { name: 'Confidentielle' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Lever la confidentialité' })).toBeInTheDocument()
    c.confidentielle = false
  })

  it('le juriste ne voit pas le bouton', async () => {
    const c = CONVENTIONS_FICTIVES.find((x) => !x.confidentielle)!
    ouvrir(`/conventions/${c.id}`, 'juriste')
    expect(await screen.findByRole('heading', { name: 'Fiche convention' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /confidential/i })).not.toBeInTheDocument()
  })
})
