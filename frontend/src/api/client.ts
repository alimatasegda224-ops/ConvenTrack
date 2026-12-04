/**
 * Accès à l'API ConvenTrack.
 * Tant que le backend n'est pas prêt, VITE_DONNEES_FICTIVES=true renvoie les données de src/donnees/.
 * Les écrans n'appellent que ces fonctions : passer aux vraies données ne change pas les écrans.
 */
import type {
  Convention,
  ErreurApi,
  PageResultats,
  Partenaire,
  StatutConvention,
  Utilisateur,
} from './types'
import {
  COMPTES_FICTIFS,
  CONVENTIONS_FICTIVES,
  MOT_DE_PASSE_DEMO,
  PARTENAIRES_FICTIFS,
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

/** GET /api/conventions/{id}. */
export async function lireConvention(id: number): Promise<Convention> {
  if (FICTIF) {
    const c = CONVENTIONS_FICTIVES.find((x) => x.id === id)
    if (!c) throw new ErreurAppel(404, { code: 'INTROUVABLE', message: 'Convention introuvable' })
    return c
  }
  return appeler(`/api/conventions/${id}`)
}

/** GET /api/partenaires (US-03). */
export async function listerPartenaires(): Promise<Partenaire[]> {
  if (FICTIF) return PARTENAIRES_FICTIFS
  const page = await appeler<PageResultats<Partenaire>>('/api/partenaires')
  return page.elements
}
