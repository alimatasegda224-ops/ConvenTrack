/** Adaptateur API réservé aux tests frontend. */
import type {
  Activite,
  Convention,
  ConventionSuivie,
  Echeances,
  Engagement,
  EntreeHistorique,
  ErreurApi,
  Indicateurs,
  FichePartenaire,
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
  SuiviConvention,
  Utilisateur,
  UtilisateurAdministration,
  VersionDocument,
} from '../../api/types'
import {
  ACTIVITES_FICTIVES,
  COMPTES_FICTIFS,
  CONVENTIONS_FICTIVES,
  ENGAGEMENTS_FICTIFS,
  MOT_DE_PASSE_DEMO,
  PARAMETRES_FICTIFS,
  PARTENAIRES_FICTIFS,
  PROPOSITION_IA_DEMO,
  RESPONSABLES_FICTIFS,
  VERSIONS_FICTIVES,
} from './fictives'
import { transitionAutorisee } from '../../outils/circuit'
import { aujourdhui } from '../../outils/dates'
import { mettreAJourEngagements, mettreAJourStatuts } from '../../outils/echeances'
import { calculerIndicateurs } from '../../outils/indicateurs'

const FICTIF = true // les tests remplacent le client HTTP par cet adaptateur
const TAILLE_PAGE = 20 // ENF-03
const PROFILS = [
  'GESTIONNAIRE',
  'RESPONSABLE_SUIVI',
  'JURISTE',
  'DIRECTION',
  'ADMINISTRATEUR',
] as const
const HISTORIQUE_FICTIF: EntreeHistorique[] = []
const COURRIELS_FICTIFS = new Map<number, string>()
let DELAI_ALERTE_FICTIF = PARAMETRES_FICTIFS.delaiAlerteJours

export class ErreurAppel extends Error {
  readonly statut: number
  readonly detail: ErreurApi | null

  constructor(statut: number, detail: ErreurApi | null) {
    super(detail?.message ?? `Erreur ${statut}`)
    this.statut = statut
    this.detail = detail
  }
}

/** Appel JSON avec le cookie de session (jeton httpOnly, ADR-01). */
async function appeler<T>(url: string, options: RequestInit = {}): Promise<T> {
  const reponse = await fetch(url, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options,
  })
  if (!reponse.ok) {
    const detail = (await reponse.json().catch(() => null)) as ErreurApi | null
    throw new ErreurAppel(reponse.status, detail)
  }
  return (reponse.status === 204 ? undefined : await reponse.json()) as T
}

/** Message unique : on ne dit pas si c'est l'identifiant ou le mot de passe qui est faux (critère d'US-01). */
export const MESSAGE_IDENTIFIANTS_INVALIDES = 'Identifiant ou mot de passe incorrect'

/** POST /api/auth/connexion (US-01) : 200 utilisateur + cookie de session ; 401 sinon. */
export async function connecter(identifiant: string, motDePasse: string): Promise<Utilisateur> {
  if (FICTIF) {
    const compte = COMPTES_FICTIFS.find((c) => c.identifiant === identifiant.trim().toLowerCase())
    if (!compte || !compte.actif || motDePasse !== MOT_DE_PASSE_DEMO) {
      throw new ErreurAppel(401, { code: 'AUTH', message: MESSAGE_IDENTIFIANTS_INVALIDES })
    }
    const { id, nom, prenom, profil } = compte
    return { id, identifiant: compte.identifiant, nom, prenom, profil }
  }
  try {
    return await appeler<Utilisateur>('/api/auth/connexion', {
      method: 'POST',
      body: JSON.stringify({ identifiant, motDePasse }),
    })
  } catch (e) {
    if (e instanceof ErreurAppel && e.statut === 401) {
      throw new ErreurAppel(401, { code: 'AUTH', message: MESSAGE_IDENTIFIANTS_INVALIDES })
    }
    throw e
  }
}

/** POST /api/auth/deconnexion : 204, l'API efface le cookie de session. */
export async function deconnecter(): Promise<void> {
  if (FICTIF) return
  await appeler<void>('/api/auth/deconnexion', { method: 'POST' })
}

/** Simule un cookie expiré côté API : lireSession répond 401. */
let SESSION_EXPIREE = false
export function simulerSessionExpiree(expiree: boolean) {
  SESSION_EXPIREE = expiree
}

/** Abonnement du fournisseur de session aux 401 reçus en cours de navigation. */
let siSessionExpiree: (() => void) | null = null
export function surSessionExpiree(action: (() => void) | null): void {
  siSessionExpiree = action
}
/** Simule un 401 reçu par un appel quelconque, session expirée pendant la navigation. */
export function declencherSessionExpiree(): void {
  siSessionExpiree?.()
}

/** GET /api/auth/session : ici, le cookie « vit » tant que l'utilisateur est mémorisé. */
export async function lireSession(): Promise<Utilisateur> {
  const brut = sessionStorage.getItem('conventrack.utilisateur')
  if (SESSION_EXPIREE || !brut) {
    throw new ErreurAppel(401, { code: 'NON_AUTHENTIFIE', message: 'Session expirée.' })
  }
  return JSON.parse(brut) as Utilisateur
}

export interface FiltresConventions {
  q?: string
  statut?: StatutConvention
  type?: string
  pays?: string
  page?: number
}

/**
 * Ce que l'utilisateur a le droit de voir dans la liste (règle de l'API, simulée en mode fictif) :
 * les confidentielles seulement pour les gestionnaires et le responsable désigné (ENF-02, H-08),
 * et un responsable de suivi ne voit que ses conventions.
 */
function visiblePar(c: Convention, u: Utilisateur): boolean {
  if (u.profil === 'RESPONSABLE_SUIVI') return c.responsableSuiviId === u.id
  return !c.confidentielle || u.profil === 'GESTIONNAIRE'
}

function filtrerFictif(f: FiltresConventions, u: Utilisateur): Convention[] {
  const q = f.q?.trim().toLowerCase() ?? ''
  return CONVENTIONS_FICTIVES.filter(
    (c) =>
      visiblePar(c, u) &&
      (!f.statut || c.statut === f.statut) &&
      (!f.type || c.type === f.type) &&
      (!f.pays || c.partenaires.some((p) => p.pays === f.pays)) &&
      (!q ||
        [c.reference, c.intitule, ...c.partenaires.map((p) => p.nom)]
          .join(' ')
          .toLowerCase()
          .includes(q)),
  )
}

function enParametres(f: FiltresConventions): URLSearchParams {
  const paires = Object.entries(f).filter(([, v]) => v !== undefined && v !== '')
  return new URLSearchParams(paires.map(([k, v]) => [k, String(v)]))
}

/** GET /api/conventions (US-06) : 20 conventions par page (ENF-03). */
export async function listerConventions(
  f: FiltresConventions,
  utilisateur: Utilisateur,
): Promise<PageResultats<Convention>> {
  const page = f.page ?? 1
  if (FICTIF) {
    const trouvees = filtrerFictif(f, utilisateur)
    const debut = (page - 1) * TAILLE_PAGE
    return { elements: trouvees.slice(debut, debut + TAILLE_PAGE), total: trouvees.length, page }
  }
  return appeler(`/api/conventions?${enParametres({ ...f, page })}`)
}

/** Nombre de conventions par page, partagé avec l'écran pour la pagination. */
export const CONVENTIONS_PAR_PAGE = TAILLE_PAGE

/** GET /api/conventions/export (US-13) : la liste filtrée en CSV, toutes pages confondues. */
export async function exporterConventions(
  f: FiltresConventions,
  utilisateur: Utilisateur,
): Promise<Blob> {
  if (FICTIF) {
    const entete = ['Référence', 'Intitulé', 'Partenaire(s)', 'Type', 'Statut', 'Date de fin']
    const lignes = filtrerFictif(f, utilisateur).map((c) => [
      c.reference,
      c.intitule,
      c.partenaires.map((p) => p.nom).join(' / '),
      c.type,
      c.statut,
      c.dateFin,
    ])
    // Point-virgule et BOM : Excel en français ouvre le fichier avec les bons accents et colonnes.
    const csv = [entete, ...lignes]
      .map((l) => l.map((v) => `"${v.replaceAll('"', '""')}"`).join(';'))
      .join('\r\n')
    return new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' })
  }
  const reponse = await fetch(`/api/conventions/export?${enParametres(f)}`, {
    credentials: 'include',
  })
  if (!reponse.ok) throw new ErreurAppel(reponse.status, null)
  return reponse.blob()
}

/** GET /api/conventions/{id} : la fiche, avec ses versions du PDF. */
export async function lireConvention(id: number): Promise<Convention> {
  if (FICTIF) {
    const c = CONVENTIONS_FICTIVES.find((x) => x.id === id)
    if (!c) throw new ErreurAppel(404, { code: 'INTROUVABLE', message: 'Convention introuvable' })
    return { ...c, versions: [...(VERSIONS_FICTIVES[id] ?? [])] }
  }
  return appeler(`/api/conventions/${id}`)
}

/**
 * POST /api/conventions (US-04) : 201 convention au statut BROUILLON ;
 * 422 si une règle n'est pas respectée (RG-01, RG-02), avec les champs en erreur.
 */
export async function creerConvention(d: NouvelleConvention): Promise<Convention> {
  if (FICTIF) {
    if (CONVENTIONS_FICTIVES.some((c) => c.reference === d.reference)) {
      throw new ErreurAppel(422, {
        code: 'REFERENCE_EXISTANTE',
        message: 'Cette référence existe déjà.',
        champs: ['reference'],
      })
    }
    const convention: Convention = {
      id: Math.max(...CONVENTIONS_FICTIVES.map((c) => c.id)) + 1,
      reference: d.reference,
      intitule: d.intitule,
      objet: d.objet,
      type: d.type,
      dateSignature: d.dateSignature,
      dateEffet: d.dateEffet,
      dureeMois: d.dureeMois,
      dateFin: d.dateFin,
      taciteReconduction: d.taciteReconduction,
      statut: 'BROUILLON',
      confidentielle: d.confidentielle,
      partenaires: PARTENAIRES_FICTIFS.filter((p) => d.partenaireIds.includes(p.id)),
      responsableSuiviId: d.responsableSuiviId,
    }
    CONVENTIONS_FICTIVES.push(convention)
    return convention
  }
  return appeler('/api/conventions', { method: 'POST', body: JSON.stringify(d) })
}

export async function modifierConvention(id: number, d: NouvelleConvention): Promise<Convention> {
  if (FICTIF) {
    const convention = CONVENTIONS_FICTIVES.find((c) => c.id === id)
    if (!convention)
      throw new ErreurAppel(404, { code: 'INTROUVABLE', message: 'Convention introuvable' })
    Object.assign(convention, {
      ...d,
      partenaires: PARTENAIRES_FICTIFS.filter((p) => d.partenaireIds.includes(p.id)),
    })
    return { ...convention, versions: [...(VERSIONS_FICTIVES[id] ?? [])] }
  }
  return appeler(`/api/conventions/${id}`, { method: 'PUT', body: JSON.stringify(d) })
}

/** Envoi d'un fichier en multipart (le navigateur pose lui-même l'en-tête Content-Type). */
async function envoyerFichier<T>(url: string, pdf: File): Promise<T> {
  const corps = new FormData()
  corps.append('pdf', pdf)
  const reponse = await fetch(url, { method: 'POST', credentials: 'include', body: corps })
  if (!reponse.ok) {
    const detail = (await reponse.json().catch(() => null)) as ErreurApi | null
    throw new ErreurAppel(reponse.status, detail)
  }
  return (await reponse.json()) as T
}

/** Message du critère d'US-09 pour un PDF scanné (réponse 422 TEXTE_NON_LISIBLE). */
export const MESSAGE_TEXTE_NON_LISIBLE = 'Texte non lisible : saisie manuelle'

/**
 * POST /api/conventions/extraction (US-09, SEQ-2) : propositions du composant IA.
 * Rien n'est enregistré par cet appel (RG-11).
 * En mode fictif, un fichier dont le nom contient « scan » simule un PDF scanné.
 */
export const MESSAGE_IA_INDISPONIBLE = 'Le composant PDF local est indisponible.'

export async function extraireMetadonnees(pdf: File): Promise<MetadonneesProposees> {
  if (FICTIF) {
    // Un nom contenant « panne » simule le composant PDF arrêté (503).
    if (pdf.name.toLowerCase().includes('panne')) {
      throw new ErreurAppel(503, { code: 'IA_INDISPONIBLE', message: MESSAGE_IA_INDISPONIBLE })
    }
    if (pdf.name.toLowerCase().includes('scan')) {
      throw new ErreurAppel(422, { code: 'TEXTE_NON_LISIBLE', message: MESSAGE_TEXTE_NON_LISIBLE })
    }
    return structuredClone(PROPOSITION_IA_DEMO)
  }
  try {
    return await envoyerFichier<MetadonneesProposees>('/api/conventions/extraction', pdf)
  } catch (e) {
    if (e instanceof ErreurAppel && e.detail?.code === 'TEXTE_NON_LISIBLE') {
      throw new ErreurAppel(422, { code: 'TEXTE_NON_LISIBLE', message: MESSAGE_TEXTE_NON_LISIBLE })
    }
    throw e
  }
}

/** POST /api/conventions/{id}/documents (US-05) : 201 avec le numéro de la nouvelle version. */
export async function deposerVersion(conventionId: number, pdf: File): Promise<VersionDocument> {
  if (FICTIF) {
    const versions = (VERSIONS_FICTIVES[conventionId] ??= [])
    const version: VersionDocument = {
      numero: versions.length + 1,
      nomFichier: pdf.name,
      dateDepot: new Date().toISOString().slice(0, 10),
      estReference: versions.length === 0, // la première version devient la référence
    }
    versions.push(version)
    return version
  }
  return envoyerFichier(`/api/conventions/${conventionId}/documents`, pdf)
}

/**
 * Désigne la version de référence (US-05, RG-08 : une seule par convention).
 * Point d'API à ajouter au contrat du L2 : PATCH /api/conventions/{id}/documents/{n}.
 */
export async function designerReference(conventionId: number, numero: number): Promise<void> {
  if (FICTIF) {
    for (const v of VERSIONS_FICTIVES[conventionId] ?? []) v.estReference = v.numero === numero
    return
  }
  await appeler(`/api/conventions/${conventionId}/documents/${numero}`, {
    method: 'PATCH',
    body: JSON.stringify({ estReference: true }),
  })
}

export const MESSAGE_DOCUMENT_SIGNE = "Déposer d'abord le document signé"

/** PATCH /api/conventions/{id}/statut (US-07, RG-04) ; RG-03 : PDF de référence avant « Active ». */
export async function changerStatut(
  conventionId: number,
  statut: StatutConvention,
): Promise<Convention> {
  const c = CONVENTIONS_FICTIVES.find((x) => x.id === conventionId)
  if (!c) throw new ErreurAppel(404, { code: 'INTROUVABLE', message: 'Convention introuvable.' })
  if (!transitionAutorisee(c.statut, statut)) {
    throw new ErreurAppel(422, {
      code: 'RG-04',
      message: `Transition de statut interdite : ${c.statut} → ${statut}.`,
    })
  }
  if (statut === 'ACTIVE' && !(VERSIONS_FICTIVES[conventionId] ?? []).some((v) => v.estReference)) {
    throw new ErreurAppel(422, { code: 'DOCUMENT_SIGNE_MANQUANT', message: MESSAGE_DOCUMENT_SIGNE })
  }
  c.statut = statut
  return { ...c, versions: VERSIONS_FICTIVES[conventionId] ?? [] }
}

/** PATCH /api/conventions/{id}/confidentialite : modifie la convention et l'inscrit au journal. */
export async function modifierConfidentialite(
  conventionId: number,
  confidentielle: boolean,
): Promise<Convention> {
  const c = CONVENTIONS_FICTIVES.find((x) => x.id === conventionId)
  if (!c) throw new ErreurAppel(404, { code: 'INTROUVABLE', message: 'Convention introuvable.' })
  const ancienne = c.confidentielle
  c.confidentielle = confidentielle
  ajouterHistoriqueFictif(
    'convention',
    conventionId,
    'CONFIDENTIALITE_MODIFIEE',
    JSON.stringify({ ancienneValeur: ancienne, nouvelleValeur: confidentielle }),
  )
  return { ...c, versions: VERSIONS_FICTIVES[conventionId] ?? [] }
}

/** Adresse de téléchargement d'une version : GET /api/conventions/{id}/documents/{n}. */
export function adresseVersion(conventionId: number, numero: number): string {
  return `/api/conventions/${conventionId}/documents/${numero}`
}

/**
 * Responsables de suivi proposés dans le formulaire.
 * Point d'API à ajouter au contrat du L2 : GET /api/utilisateurs?profil=RESPONSABLE_SUIVI,
 * ouvert au gestionnaire (aujourd'hui /api/utilisateurs est réservé à l'administrateur).
 */
export async function listerResponsables(): Promise<Utilisateur[]> {
  if (FICTIF) {
    return RESPONSABLES_FICTIFS.map(({ id, identifiant, nom, prenom, profil }) => ({
      id,
      identifiant,
      nom,
      prenom,
      profil,
    }))
  }
  return appeler('/api/utilisateurs?profil=RESPONSABLE_SUIVI')
}

export async function listerUtilisateurs(): Promise<UtilisateurAdministration[]> {
  if (FICTIF) {
    return COMPTES_FICTIFS.map((compte) => ({
      ...compte,
      courriel: COURRIELS_FICTIFS.get(compte.id) ?? `${compte.identifiant}@example.test`,
    }))
  }
  return appeler('/api/utilisateurs')
}

export async function listerProfils(): Promise<UtilisateurAdministration['profil'][]> {
  if (FICTIF) return [...PROFILS]
  return appeler('/api/profils')
}

function ajouterHistoriqueFictif(
  entite: string,
  entiteId: number,
  action: string,
  details: string,
) {
  const ligne: EntreeHistorique = {
    id: Math.max(0, ...HISTORIQUE_FICTIF.map((e) => e.id)) + 1,
    entite,
    entiteId,
    action,
    details,
    creeLe: new Date().toISOString(),
    utilisateur: null,
  }
  HISTORIQUE_FICTIF.unshift(ligne)
}

export async function creerUtilisateur(d: NouvelUtilisateur): Promise<UtilisateurAdministration> {
  if (FICTIF) {
    const compte = {
      id: Math.max(0, ...COMPTES_FICTIFS.map((u) => u.id)) + 1,
      identifiant: d.identifiant.trim().toLowerCase(),
      nom: d.nom.trim(),
      prenom: d.prenom.trim(),
      profil: d.profil,
      actif: true,
    }
    COMPTES_FICTIFS.push(compte)
    COURRIELS_FICTIFS.set(compte.id, d.courriel)
    ajouterHistoriqueFictif('utilisateur', compte.id, 'CREATION', '{}')
    return { ...compte, courriel: d.courriel }
  }
  return appeler('/api/utilisateurs', { method: 'POST', body: JSON.stringify(d) })
}

export async function modifierUtilisateur(
  id: number,
  d: ModificationUtilisateur,
): Promise<UtilisateurAdministration> {
  if (FICTIF) {
    const compte = COMPTES_FICTIFS.find((u) => u.id === id)
    if (!compte) throw new ErreurAppel(404, { code: 'INTROUVABLE', message: 'Compte introuvable' })
    Object.assign(compte, d)
    COURRIELS_FICTIFS.set(id, d.courriel)
    ajouterHistoriqueFictif('utilisateur', id, 'MODIFICATION', JSON.stringify(d))
    return { ...compte, courriel: d.courriel }
  }
  return appeler(`/api/utilisateurs/${id}`, { method: 'PATCH', body: JSON.stringify(d) })
}

export async function modifierActivationUtilisateur(
  id: number,
  actif: boolean,
): Promise<UtilisateurAdministration> {
  if (FICTIF) {
    const compte = COMPTES_FICTIFS.find((u) => u.id === id)
    if (!compte) throw new ErreurAppel(404, { code: 'INTROUVABLE', message: 'Compte introuvable' })
    compte.actif = actif
    ajouterHistoriqueFictif('utilisateur', id, actif ? 'ACTIVATION' : 'DESACTIVATION', '')
    return {
      ...compte,
      courriel: COURRIELS_FICTIFS.get(id) ?? `${compte.identifiant}@example.test`,
    }
  }
  return appeler(`/api/utilisateurs/${id}/actif`, {
    method: 'PATCH',
    body: JSON.stringify({ actif }),
  })
}

export async function listerHistorique(entite?: string): Promise<EntreeHistorique[]> {
  if (FICTIF) return HISTORIQUE_FICTIF.filter((e) => !entite || e.entite === entite)
  const p = new URLSearchParams({ limite: '100' })
  if (entite) p.set('entite', entite)
  return appeler(`/api/historique?${p}`)
}

/** GET /api/conventions/{id}/historique (US-19) : 404 si la convention n'existe pas. */
export async function lireHistoriqueConvention(conventionId: number): Promise<EntreeHistorique[]> {
  if (!CONVENTIONS_FICTIVES.some((c) => c.id === conventionId)) {
    throw new ErreurAppel(404, { code: 'INTROUVABLE', message: 'Convention introuvable.' })
  }
  return HISTORIQUE_FICTIF.filter((e) => e.entite === 'convention' && e.entiteId === conventionId)
}

export async function lireParametre(cle: string): Promise<{ cle: string; valeur: string }> {
  if (FICTIF && cle === 'delaiAlerteJours') {
    return { cle, valeur: String(DELAI_ALERTE_FICTIF) }
  }
  return appeler(`/api/parametres/${encodeURIComponent(cle)}`)
}

export async function modifierParametre(
  cle: string,
  valeur: string,
): Promise<{ cle: string; valeur: string }> {
  if (FICTIF && cle === 'delaiAlerteJours') {
    const nombre = Number(valeur)
    if (!Number.isInteger(nombre) || nombre < 1 || nombre > 365) {
      throw new ErreurAppel(422, {
        code: 'PARAMETRE_INVALIDE',
        message: 'Le délai doit être compris entre 1 et 365 jours.',
      })
    }
    DELAI_ALERTE_FICTIF = nombre
    PARAMETRES_FICTIFS.delaiAlerteJours = nombre
    ajouterHistoriqueFictif('parametre', 0, 'MODIFICATION', JSON.stringify({ valeur }))
    return { cle, valeur }
  }
  return appeler(`/api/parametres/${encodeURIComponent(cle)}`, {
    method: 'PUT',
    body: JSON.stringify({ valeur }),
  })
}

/** GET /api/partenaires : tous les partenaires, pour les listes de choix des formulaires. */
export async function listerPartenaires(): Promise<Partenaire[]> {
  if (FICTIF) return [...PARTENAIRES_FICTIFS]
  const page = await appeler<PageResultats<Partenaire>>('/api/partenaires?tous=true')
  return page.elements
}

/** Comparaison sans casse, sans accents et sans espaces superflus (« Université » = « universite »). */
export function normaliser(texte: string): string {
  return texte
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
}

/** Doublon (US-03) : même nom, ou même sigle, dans le même pays. */
export function trouverDoublon(
  d: Pick<NouveauPartenaire, 'nom' | 'sigle' | 'pays'>,
  existants: Partenaire[],
): Partenaire | undefined {
  return existants.find(
    (p) =>
      normaliser(p.pays) === normaliser(d.pays) &&
      (normaliser(p.nom) === normaliser(d.nom) ||
        (Boolean(d.sigle?.trim()) && normaliser(p.sigle ?? '') === normaliser(d.sigle ?? ''))),
  )
}

export const MESSAGE_PARTENAIRE_EXISTANT = 'Partenaire déjà existant'

/** GET /api/partenaires?q=&pays= (US-03) : recherche sur le nom, le sigle et la ville. */
export async function rechercherPartenaires(
  f: { q?: string; pays?: string } = {},
): Promise<Partenaire[]> {
  if (FICTIF) {
    const q = normaliser(f.q ?? '')
    return PARTENAIRES_FICTIFS.filter(
      (p) =>
        (!f.pays || p.pays === f.pays) &&
        (!q || normaliser(`${p.nom} ${p.sigle ?? ''} ${p.ville ?? ''}`).includes(q)),
    ).sort((a, b) => a.nom.localeCompare(b.nom, 'fr'))
  }
  const page = await appeler<PageResultats<Partenaire>>(`/api/partenaires?${enParametres(f)}`)
  return page.elements
}

/**
 * POST /api/partenaires (US-03) : 201 partenaire créé ; 409 doublon (avec l'identifiant de la
 * fiche existante), sauf si confirmerDoublon est vrai ; 422 champ manquant.
 */
export async function creerPartenaire(d: NouveauPartenaire): Promise<Partenaire> {
  if (FICTIF) {
    const doublon = trouverDoublon(d, PARTENAIRES_FICTIFS)
    if (doublon && !d.confirmerDoublon) {
      throw new ErreurAppel(409, {
        code: 'DOUBLON',
        message: MESSAGE_PARTENAIRE_EXISTANT,
        idExistant: doublon.id,
      })
    }
    const partenaire: Partenaire = {
      id: Math.max(...PARTENAIRES_FICTIFS.map((p) => p.id)) + 1,
      nom: d.nom,
      sigle: d.sigle,
      typeOrganisation: d.typeOrganisation,
      pays: d.pays,
      ville: d.ville,
      siteWeb: d.siteWeb,
      contacts: d.contacts,
    }
    PARTENAIRES_FICTIFS.push(partenaire)
    return partenaire
  }
  return appeler('/api/partenaires', { method: 'POST', body: JSON.stringify(d) })
}

/** GET /api/partenaires/{id} (US-16) : la fiche et les conventions que l'utilisateur peut voir. */
export async function lirePartenaire(
  id: number,
  utilisateur: Utilisateur,
): Promise<FichePartenaire> {
  if (FICTIF) {
    const partenaire = PARTENAIRES_FICTIFS.find((p) => p.id === id)
    if (!partenaire) {
      throw new ErreurAppel(404, { code: 'INTROUVABLE', message: 'Partenaire introuvable' })
    }
    const conventions = CONVENTIONS_FICTIVES.filter(
      (c) => visiblePar(c, utilisateur) && c.partenaires.some((p) => p.id === id),
    )
    return { partenaire, conventions }
  }
  return appeler(`/api/partenaires/${id}`)
}

/**
 * GET /api/alertes/echeances (US-08, SEQ-1) : l'API met d'abord les statuts à jour
 * (RG-05, RG-06), puis renvoie les conventions à renouveler et les expirées.
 * Réservé au gestionnaire (403 sinon).
 */
export async function listerEcheances(utilisateur: Utilisateur): Promise<Echeances> {
  if (FICTIF) {
    const jour = aujourdhui()
    const { delaiAlerteJours } = PARAMETRES_FICTIFS
    mettreAJourStatuts(CONVENTIONS_FICTIVES, jour, delaiAlerteJours)
    const visibles = CONVENTIONS_FICTIVES.filter((c) => visiblePar(c, utilisateur))
    return {
      // la plus proche de sa fin d'abord ; pour les expirées, la plus récente d'abord
      aRenouveler: visibles
        .filter((c) => c.statut === 'A_RENOUVELER')
        .sort((a, b) => a.dateFin.localeCompare(b.dateFin)),
      expirees: visibles
        .filter((c) => c.statut === 'EXPIREE')
        .sort((a, b) => b.dateFin.localeCompare(a.dateFin)),
      delaiAlerteJours,
      derniereMiseAJour: `${jour}T02:00`, // heure du cron nocturne (CDC § 9.1)
    }
  }
  return appeler('/api/alertes/echeances')
}

/**
 * POST /api/conventions/{id}/avenants (US-15) : enregistre le renouvellement d'une convention
 * à renouveler. Multipart : nouvelleDateFin et le PDF signé. La convention repasse Active
 * avec sa nouvelle date de fin ; 422 RG-07 si la nouvelle fin n'est pas après l'actuelle.
 */
export async function enregistrerRenouvellement(
  conventionId: number,
  nouvelleDateFin: string,
  pdf: File,
): Promise<Convention> {
  if (FICTIF) {
    const c = CONVENTIONS_FICTIVES.find((x) => x.id === conventionId)
    if (!c) throw new ErreurAppel(404, { code: 'INTROUVABLE', message: 'Convention introuvable' })
    if (nouvelleDateFin <= c.dateFin) {
      throw new ErreurAppel(422, {
        code: 'RG-07',
        message: 'La nouvelle date de fin doit être postérieure à la date de fin actuelle.',
        champs: ['nouvelleDateFin'],
      })
    }
    await deposerVersion(conventionId, pdf)
    c.dateFin = nouvelleDateFin
    c.statut = 'ACTIVE'
    return { ...c }
  }
  const corps = new FormData()
  corps.append('nouvelleDateFin', nouvelleDateFin)
  corps.append('pdf', pdf)
  const reponse = await fetch(`/api/conventions/${conventionId}/avenants`, {
    method: 'POST',
    credentials: 'include',
    body: corps,
  })
  if (!reponse.ok) {
    const detail = (await reponse.json().catch(() => null)) as ErreurApi | null
    throw new ErreurAppel(reponse.status, detail)
  }
  return (await reponse.json()) as Convention
}

/** Statuts des conventions dont on suit les engagements : signées et en cours. */
const STATUTS_SUIVIS: StatutConvention[] = ['ACTIVE', 'A_RENOUVELER']

/**
 * Mode fictif : la convention si l'utilisateur peut la suivre ; 404 sinon, ou 403 si
 * un responsable de suivi demande la convention d'un autre (RG-09).
 */
function conventionSuivie(id: number, u: Utilisateur): Convention {
  const c = CONVENTIONS_FICTIVES.find((x) => x.id === id)
  if (!c) throw new ErreurAppel(404, { code: 'INTROUVABLE', message: 'Convention introuvable' })
  if (!visiblePar(c, u)) {
    throw new ErreurAppel(403, {
      code: 'RG-09',
      message: "Cette convention n'est pas sous votre suivi.",
    })
  }
  return c
}

/**
 * « Mes conventions » (M4, US-12) : conventions suivies, avec leurs engagements en retard.
 * Un responsable de suivi ne voit que les siennes (RG-09).
 * Point d'API à ajouter au contrat du L2 : GET /api/suivi (une seule requête, page légère en 3G).
 */
export async function listerSuivi(utilisateur: Utilisateur): Promise<ConventionSuivie[]> {
  if (FICTIF) {
    mettreAJourEngagements(ENGAGEMENTS_FICTIFS, aujourdhui())
    return CONVENTIONS_FICTIVES.filter(
      (c) => STATUTS_SUIVIS.includes(c.statut) && visiblePar(c, utilisateur),
    )
      .map((convention) => {
        const siens = ENGAGEMENTS_FICTIFS.filter((e) => e.conventionId === convention.id)
        return {
          convention,
          nbEngagements: siens.length,
          nbEnRetard: siens.filter((e) => e.statut === 'EN_RETARD').length,
        }
      })
      .sort(
        (a, b) =>
          b.nbEnRetard - a.nbEnRetard ||
          a.convention.reference.localeCompare(b.convention.reference),
      )
  }
  return appeler('/api/suivi')
}

/**
 * Suivi d'une convention (M4) : GET /api/conventions/{id}/engagements (US-12) et
 * GET /api/conventions/{id}/activites (US-14 ; le L2 ne prévoit que le POST : GET à ajouter).
 * L'API met les retards à jour avant de répondre (RG-10) ; 403 si RG-09 n'est pas respectée.
 */
export async function lireSuivi(id: number, utilisateur: Utilisateur): Promise<SuiviConvention> {
  if (FICTIF) {
    const convention = conventionSuivie(id, utilisateur)
    mettreAJourEngagements(ENGAGEMENTS_FICTIFS, aujourdhui())
    return {
      convention: { ...convention },
      engagements: ENGAGEMENTS_FICTIFS.filter((e) => e.conventionId === id)
        .map((e) => ({ ...e }))
        .sort((a, b) => a.echeance.localeCompare(b.echeance)),
      activites: ACTIVITES_FICTIVES.filter((a) => a.conventionId === id)
        .map((a) => ({ ...a }))
        .sort((a, b) => b.dateActivite.localeCompare(a.dateActivite)),
    }
  }
  const [convention, engagements, activites] = await Promise.all([
    lireConvention(id),
    appeler<Engagement[]>(`/api/conventions/${id}/engagements`),
    appeler<Activite[]>(`/api/conventions/${id}/activites`),
  ])
  return { convention, engagements, activites }
}

/** POST /api/conventions/{id}/engagements (US-12) : 201 au statut « À réaliser » (ou « En retard »). */
export async function ajouterEngagement(
  conventionId: number,
  d: NouvelEngagement,
  utilisateur: Utilisateur,
): Promise<Engagement> {
  if (FICTIF) {
    conventionSuivie(conventionId, utilisateur)
    const engagement: Engagement = {
      id: Math.max(0, ...ENGAGEMENTS_FICTIFS.map((e) => e.id)) + 1,
      conventionId,
      ...d,
      statut: 'A_REALISER',
    }
    mettreAJourEngagements([engagement], aujourdhui())
    ENGAGEMENTS_FICTIFS.push(engagement)
    return { ...engagement }
  }
  return appeler(`/api/conventions/${conventionId}/engagements`, {
    method: 'POST',
    body: JSON.stringify(d),
  })
}

/** PATCH /api/conventions/{id}/engagements : l'engagement passe « Réalisé » (US-12). */
export async function marquerRealise(
  conventionId: number,
  engagementId: number,
  utilisateur: Utilisateur,
): Promise<Engagement> {
  if (FICTIF) {
    conventionSuivie(conventionId, utilisateur)
    const e = ENGAGEMENTS_FICTIFS.find(
      (x) => x.id === engagementId && x.conventionId === conventionId,
    )
    if (!e) throw new ErreurAppel(404, { code: 'INTROUVABLE', message: 'Engagement introuvable' })
    e.statut = 'REALISE'
    return { ...e }
  }
  return appeler(`/api/conventions/${conventionId}/engagements`, {
    method: 'PATCH',
    body: JSON.stringify({ id: engagementId, statut: 'REALISE' }),
  })
}

/** POST /api/conventions/{id}/activites (US-14) : 201 ; 403 si RG-09 n'est pas respectée. */
export async function ajouterActivite(
  conventionId: number,
  d: NouvelleActivite,
  utilisateur: Utilisateur,
): Promise<Activite> {
  if (FICTIF) {
    conventionSuivie(conventionId, utilisateur)
    const activite: Activite = {
      id: Math.max(0, ...ACTIVITES_FICTIVES.map((a) => a.id)) + 1,
      conventionId,
      ...d,
    }
    ACTIVITES_FICTIVES.push(activite)
    return { ...activite }
  }
  return appeler(`/api/conventions/${conventionId}/activites`, {
    method: 'POST',
    body: JSON.stringify(d),
  })
}

/**
 * GET /api/indicateurs (US-10) : comptages par statut, type et pays ; Direction et Gestionnaire.
 * Les statuts sont d'abord mis à jour (RG-05, RG-06), comme pour les échéances.
 */
export async function lireIndicateurs(): Promise<Indicateurs> {
  if (FICTIF) {
    const jour = aujourdhui()
    mettreAJourStatuts(CONVENTIONS_FICTIVES, jour, PARAMETRES_FICTIFS.delaiAlerteJours)
    return calculerIndicateurs(CONVENTIONS_FICTIVES, PARTENAIRES_FICTIFS.length, jour)
  }
  return appeler('/api/indicateurs')
}
