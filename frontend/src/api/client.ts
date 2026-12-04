/**
 * Accès à l'API ConvenTrack.
 * Tant que le backend n'est pas prêt, VITE_DONNEES_FICTIVES=true renvoie les données de src/donnees/.
 * Les écrans n'appellent que ces fonctions : passer aux vraies données ne change pas les écrans.
 */
import type {
  Convention,
  ErreurApi,
  MetadonneesProposees,
  NouvelleConvention,
  PageResultats,
  Partenaire,
  StatutConvention,
  Utilisateur,
  VersionDocument,
} from './types'
import {
  COMPTES_FICTIFS,
  CONVENTIONS_FICTIVES,
  MOT_DE_PASSE_DEMO,
  PARTENAIRES_FICTIFS,
  PROPOSITION_IA_DEMO,
  RESPONSABLES_FICTIFS,
  VERSIONS_FICTIVES,
} from '../donnees/fictives'

const FICTIF = import.meta.env.VITE_DONNEES_FICTIVES !== 'false'
const TAILLE_PAGE = 20 // ENF-03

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
export async function extraireMetadonnees(pdf: File): Promise<MetadonneesProposees> {
  if (FICTIF) {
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

/** GET /api/partenaires (US-03). */
export async function listerPartenaires(): Promise<Partenaire[]> {
  if (FICTIF) return PARTENAIRES_FICTIFS
  const page = await appeler<PageResultats<Partenaire>>('/api/partenaires')
  return page.elements
}
