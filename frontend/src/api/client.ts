/** Client HTTP du frontend. Toutes les données métier proviennent de l'API FastAPI. */
import type {
  Activite,
  Convention,
  ConventionSuivie,
  Echeances,
  Engagement,
  EntreeHistorique,
  ErreurApi,
  FichePartenaire,
  Indicateurs,
  MetadonneesProposees,
  ModificationUtilisateur,
  NouveauPartenaire,
  NouvelEngagement,
  NouvelleActivite,
  NouvelleConvention,
  NouvelUtilisateur,
  PageResultats,
  Partenaire,
  StatutConvention,
  StatutNotificationsCourriel,
  SuiviConvention,
  Utilisateur,
  UtilisateurAdministration,
  VersionDocument,
} from './types'

const TAILLE_PAGE = 20

export class ErreurAppel extends Error {
  readonly statut: number
  readonly detail: ErreurApi | null

  constructor(statut: number, detail: ErreurApi | null) {
    super(detail?.message ?? `Erreur ${statut}`)
    this.statut = statut
    this.detail = detail
  }
}

/**
 * Session expirée en cours de navigation : un 401 reçu ailleurs qu'à la connexion ou à la
 * vérification du démarrage prévient le fournisseur de session, qui renvoie à la connexion.
 */
let siSessionExpiree: (() => void) | null = null

export function surSessionExpiree(action: (() => void) | null): void {
  siSessionExpiree = action
}

const SANS_ALERTE_401 = ['/api/auth/connexion', '/api/auth/session', '/api/auth/deconnexion']

/** fetch avec le cookie de session ; signale un 401 inattendu (session expirée). */
async function envoyer(url: string, options: RequestInit = {}): Promise<Response> {
  const reponse = await fetch(url, { credentials: 'include', ...options })
  if (reponse.status === 401 && !SANS_ALERTE_401.includes(url)) siSessionExpiree?.()
  return reponse
}

async function appeler<T>(url: string, options: RequestInit = {}): Promise<T> {
  const reponse = await envoyer(url, {
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options,
  })
  if (!reponse.ok) {
    const detail = (await reponse.json().catch(() => null)) as ErreurApi | null
    throw new ErreurAppel(reponse.status, detail)
  }
  return (reponse.status === 204 ? undefined : await reponse.json()) as T
}

export const MESSAGE_IDENTIFIANTS_INVALIDES = 'Identifiant ou mot de passe incorrect'

export async function connecter(identifiant: string, motDePasse: string): Promise<Utilisateur> {
  try {
    return await appeler<Utilisateur>('/api/auth/connexion', {
      method: 'POST',
      body: JSON.stringify({ identifiant, motDePasse }),
    })
  } catch (erreur) {
    if (erreur instanceof ErreurAppel && erreur.statut === 401) {
      throw new ErreurAppel(401, { code: 'AUTH', message: MESSAGE_IDENTIFIANTS_INVALIDES })
    }
    throw erreur
  }
}

export async function deconnecter(): Promise<void> {
  await appeler<void>('/api/auth/deconnexion', { method: 'POST' })
}

/**
 * GET /api/auth/session : l'utilisateur du cookie de session, ou 401 si le cookie est absent ou
 * expiré. Appelé au démarrage pour ne pas croire connecté un utilisateur dont la session est finie.
 */
export async function lireSession(): Promise<Utilisateur> {
  return appeler('/api/auth/session')
}

export interface FiltresConventions {
  q?: string
  statut?: StatutConvention
  type?: string
  pays?: string
  page?: number
}

function enParametres(filtres: object): URLSearchParams {
  const paires = Object.entries(filtres).filter(
    ([, valeur]) => valeur !== undefined && valeur !== '',
  )
  return new URLSearchParams(paires.map(([cle, valeur]) => [cle, String(valeur)]))
}

export async function listerConventions(
  filtres: FiltresConventions,
  _utilisateur: Utilisateur,
): Promise<PageResultats<Convention>> {
  void _utilisateur // Le backend identifie l’acteur depuis le cookie HTTP-only.
  return appeler(`/api/conventions?${enParametres({ ...filtres, page: filtres.page ?? 1 })}`)
}

export const CONVENTIONS_PAR_PAGE = TAILLE_PAGE

export async function exporterConventions(
  filtres: FiltresConventions,
  _utilisateur: Utilisateur,
): Promise<Blob> {
  void _utilisateur // Le backend identifie l’acteur depuis le cookie HTTP-only.
  const reponse = await envoyer(`/api/conventions/export?${enParametres(filtres)}`)
  if (!reponse.ok) throw new ErreurAppel(reponse.status, null)
  return reponse.blob()
}

export async function lireConvention(id: number): Promise<Convention> {
  return appeler(`/api/conventions/${id}`)
}

export async function creerConvention(donnees: NouvelleConvention): Promise<Convention> {
  return appeler('/api/conventions', { method: 'POST', body: JSON.stringify(donnees) })
}

export async function modifierConvention(
  id: number,
  donnees: NouvelleConvention,
): Promise<Convention> {
  return appeler(`/api/conventions/${id}`, { method: 'PUT', body: JSON.stringify(donnees) })
}

async function envoyerFichier<T>(url: string, pdf: File): Promise<T> {
  const corps = new FormData()
  corps.append('pdf', pdf)
  const reponse = await envoyer(url, { method: 'POST', body: corps })
  if (!reponse.ok) {
    const detail = (await reponse.json().catch(() => null)) as ErreurApi | null
    throw new ErreurAppel(reponse.status, detail)
  }
  return (await reponse.json()) as T
}

export const MESSAGE_TEXTE_NON_LISIBLE = 'Texte non lisible : saisie manuelle'

/** Réponse 503 IA_INDISPONIBLE : le lecteur PDF local (texte ou OCR) ne répond pas. */
export const MESSAGE_IA_INDISPONIBLE = 'Le composant PDF local est indisponible.'

/**
 * POST /api/conventions/extraction (US-09, US-20) : propositions du composant IA, rien n'est
 * enregistré. 422 TEXTE_NON_LISIBLE : rien d'exploitable, même après OCR d'un PDF scanné ;
 * 503 IA_INDISPONIBLE : le composant ne répond pas, la saisie manuelle reste possible.
 */
export async function extraireMetadonnees(pdf: File): Promise<MetadonneesProposees> {
  try {
    return await envoyerFichier<MetadonneesProposees>('/api/conventions/extraction', pdf)
  } catch (erreur) {
    if (erreur instanceof ErreurAppel && erreur.detail?.code === 'TEXTE_NON_LISIBLE') {
      throw new ErreurAppel(422, { code: 'TEXTE_NON_LISIBLE', message: MESSAGE_TEXTE_NON_LISIBLE })
    }
    if (erreur instanceof ErreurAppel && erreur.detail?.code === 'IA_INDISPONIBLE') {
      throw new ErreurAppel(503, { code: 'IA_INDISPONIBLE', message: MESSAGE_IA_INDISPONIBLE })
    }
    throw erreur
  }
}

export async function deposerVersion(conventionId: number, pdf: File): Promise<VersionDocument> {
  return envoyerFichier(`/api/conventions/${conventionId}/documents`, pdf)
}

export async function designerReference(conventionId: number, numero: number): Promise<void> {
  await appeler(`/api/conventions/${conventionId}/documents/${numero}`, {
    method: 'PATCH',
    body: JSON.stringify({ estReference: true }),
  })
}

export const MESSAGE_DOCUMENT_SIGNE = "Déposer d'abord le document signé"

/**
 * PATCH /api/conventions/{id}/statut (US-07, RG-04) : 200 avec la convention modifiée ;
 * 422 RG-04 si la transition est interdite. RG-03 (PDF signé avant « Active ») est vérifiée ici
 * en attendant que l'API la contrôle elle-même.
 */
export async function changerStatut(
  conventionId: number,
  statut: StatutConvention,
): Promise<Convention> {
  if (statut === 'ACTIVE') {
    const c = await lireConvention(conventionId)
    if (!c.versions?.some((v) => v.estReference)) {
      throw new ErreurAppel(422, {
        code: 'DOCUMENT_SIGNE_MANQUANT',
        message: MESSAGE_DOCUMENT_SIGNE,
      })
    }
  }
  return appeler(`/api/conventions/${conventionId}/statut`, {
    method: 'PATCH',
    body: JSON.stringify({ statut }),
  })
}

/** PATCH /api/conventions/{id}/confidentialite (gestionnaire) : la convention modifiée. */
export async function modifierConfidentialite(
  conventionId: number,
  confidentielle: boolean,
): Promise<Convention> {
  return appeler(`/api/conventions/${conventionId}/confidentialite`, {
    method: 'PATCH',
    body: JSON.stringify({ confidentielle }),
  })
}

export function adresseVersion(conventionId: number, numero: number): string {
  return `/api/conventions/${conventionId}/documents/${numero}`
}

export async function listerResponsables(): Promise<Utilisateur[]> {
  return appeler('/api/utilisateurs?profil=RESPONSABLE_SUIVI')
}

export async function listerUtilisateurs(): Promise<UtilisateurAdministration[]> {
  return appeler('/api/utilisateurs')
}

export async function listerProfils(): Promise<UtilisateurAdministration['profil'][]> {
  return appeler('/api/profils')
}

export async function creerUtilisateur(
  donnees: NouvelUtilisateur,
): Promise<UtilisateurAdministration> {
  return appeler('/api/utilisateurs', { method: 'POST', body: JSON.stringify(donnees) })
}

export async function modifierUtilisateur(
  id: number,
  donnees: ModificationUtilisateur,
): Promise<UtilisateurAdministration> {
  return appeler(`/api/utilisateurs/${id}`, { method: 'PATCH', body: JSON.stringify(donnees) })
}

export async function modifierActivationUtilisateur(
  id: number,
  actif: boolean,
): Promise<UtilisateurAdministration> {
  return appeler(`/api/utilisateurs/${id}/actif`, {
    method: 'PATCH',
    body: JSON.stringify({ actif }),
  })
}

export async function listerHistorique(entite?: string): Promise<EntreeHistorique[]> {
  return appeler(`/api/historique?${enParametres({ entite, limite: 100 })}`)
}

/**
 * GET /api/conventions/{id}/historique (US-19) : le journal d'une convention, du plus récent au
 * plus ancien. Réservé à l'administrateur côté API. La réponse ne porte ni l'entité ni son id :
 * on les ajoute pour l'afficher comme l'historique général.
 */
export async function lireHistoriqueConvention(conventionId: number): Promise<EntreeHistorique[]> {
  const lignes = await appeler<Omit<EntreeHistorique, 'entite' | 'entiteId'>[]>(
    `/api/conventions/${conventionId}/historique`,
  )
  return lignes.map((l) => ({ ...l, entite: 'convention', entiteId: conventionId }))
}

export async function lireParametre(cle: string): Promise<{ cle: string; valeur: string }> {
  return appeler(`/api/parametres/${encodeURIComponent(cle)}`)
}

export async function modifierParametre(
  cle: string,
  valeur: string,
): Promise<{ cle: string; valeur: string }> {
  return appeler(`/api/parametres/${encodeURIComponent(cle)}`, {
    method: 'PUT',
    body: JSON.stringify({ valeur }),
  })
}

export async function lireStatutNotificationsCourriel(): Promise<StatutNotificationsCourriel> {
  return appeler('/api/notifications/courriels/statut')
}

export async function listerPartenaires(): Promise<Partenaire[]> {
  const page = await appeler<PageResultats<Partenaire>>('/api/partenaires?tous=true')
  return page.elements
}

export function normaliser(texte: string): string {
  return texte
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
}

export function trouverDoublon(
  donnees: Pick<NouveauPartenaire, 'nom' | 'sigle' | 'pays'>,
  existants: Partenaire[],
): Partenaire | undefined {
  return existants.find(
    (partenaire) =>
      normaliser(partenaire.pays) === normaliser(donnees.pays) &&
      (normaliser(partenaire.nom) === normaliser(donnees.nom) ||
        (Boolean(donnees.sigle?.trim()) &&
          normaliser(partenaire.sigle ?? '') === normaliser(donnees.sigle ?? ''))),
  )
}

export const MESSAGE_PARTENAIRE_EXISTANT = 'Partenaire déjà existant'

export async function rechercherPartenaires(
  filtres: { q?: string; pays?: string } = {},
): Promise<Partenaire[]> {
  const page = await appeler<PageResultats<Partenaire>>(`/api/partenaires?${enParametres(filtres)}`)
  return page.elements
}

export async function creerPartenaire(donnees: NouveauPartenaire): Promise<Partenaire> {
  return appeler('/api/partenaires', { method: 'POST', body: JSON.stringify(donnees) })
}

export async function lirePartenaire(
  id: number,
  _utilisateur: Utilisateur,
): Promise<FichePartenaire> {
  void _utilisateur // Le backend identifie l’acteur depuis le cookie HTTP-only.
  return appeler(`/api/partenaires/${id}`)
}

export async function listerEcheances(_utilisateur: Utilisateur): Promise<Echeances> {
  void _utilisateur // Le backend identifie l’acteur depuis le cookie HTTP-only.
  return appeler('/api/alertes/echeances')
}

export async function enregistrerRenouvellement(
  conventionId: number,
  nouvelleDateFin: string,
  pdf: File,
): Promise<Convention> {
  const corps = new FormData()
  corps.append('nouvelleDateFin', nouvelleDateFin)
  corps.append('pdf', pdf)
  const reponse = await envoyer(`/api/conventions/${conventionId}/avenants`, {
    method: 'POST',
    body: corps,
  })
  if (!reponse.ok) {
    const detail = (await reponse.json().catch(() => null)) as ErreurApi | null
    throw new ErreurAppel(reponse.status, detail)
  }
  return (await reponse.json()) as Convention
}

export async function listerSuivi(_utilisateur: Utilisateur): Promise<ConventionSuivie[]> {
  void _utilisateur // Le backend identifie l’acteur depuis le cookie HTTP-only.
  return appeler('/api/suivi')
}

export async function lireSuivi(id: number, _utilisateur: Utilisateur): Promise<SuiviConvention> {
  void _utilisateur // Le backend identifie l’acteur depuis le cookie HTTP-only.
  const [convention, engagements, activites] = await Promise.all([
    lireConvention(id),
    appeler<Engagement[]>(`/api/conventions/${id}/engagements`),
    appeler<Activite[]>(`/api/conventions/${id}/activites`),
  ])
  return { convention, engagements, activites }
}

export async function ajouterEngagement(
  conventionId: number,
  donnees: NouvelEngagement,
  _utilisateur: Utilisateur,
): Promise<Engagement> {
  void _utilisateur // Le backend identifie l’acteur depuis le cookie HTTP-only.
  return appeler(`/api/conventions/${conventionId}/engagements`, {
    method: 'POST',
    body: JSON.stringify(donnees),
  })
}

export async function marquerRealise(
  conventionId: number,
  engagementId: number,
  _utilisateur: Utilisateur,
): Promise<Engagement> {
  void _utilisateur // Le backend identifie l’acteur depuis le cookie HTTP-only.
  return appeler(`/api/conventions/${conventionId}/engagements`, {
    method: 'PATCH',
    body: JSON.stringify({ id: engagementId, statut: 'REALISE' }),
  })
}

export async function ajouterActivite(
  conventionId: number,
  donnees: NouvelleActivite,
  _utilisateur: Utilisateur,
): Promise<Activite> {
  void _utilisateur // Le backend identifie l’acteur depuis le cookie HTTP-only.
  return appeler(`/api/conventions/${conventionId}/activites`, {
    method: 'POST',
    body: JSON.stringify(donnees),
  })
}

export async function lireIndicateurs(): Promise<Indicateurs> {
  return appeler('/api/indicateurs')
}
