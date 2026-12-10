/**
 * Droits d'accès de l'interface par profil (CDC § 4.1, H-08, critères d'US-01, US-02 et US-10).
 * L'interface masque ce que le profil ne peut pas faire ; l'API refuse aussi (403, ENF-01).
 */
import type { Profil } from '../api/types'

/** Libellés affichés à côté du nom de l'utilisateur (maquette M1 : « Awa (Gestionnaire DCEFC) »). */
export const LIBELLES_PROFIL: Record<Profil, string> = {
  GESTIONNAIRE: 'Gestionnaire DCEFC',
  RESPONSABLE_SUIVI: 'Responsable de suivi',
  JURISTE: 'Juriste',
  DIRECTION: 'Direction',
  ADMINISTRATEUR: 'Administrateur',
}

export interface EntreeMenu {
  chemin: string
  libelle: string
}

const ECHEANCES = { chemin: '/echeances', libelle: 'Échéances' }
const CONVENTIONS = { chemin: '/conventions', libelle: 'Conventions' }
const PARTENAIRES = { chemin: '/partenaires', libelle: 'Partenaires' }
const ENGAGEMENTS = { chemin: '/engagements', libelle: 'Engagements' }
const INDICATEURS = { chemin: '/indicateurs', libelle: 'Indicateurs' }
const ADMINISTRATION = { chemin: '/administration', libelle: 'Administration' }

/** Menus visibles ; le premier est la page d'accueil du profil. */
export const MENUS: Record<Profil, EntreeMenu[]> = {
  // Awa arrive sur les échéances : « une liste À renouveler visible dès la connexion » (persona L1).
  GESTIONNAIRE: [ECHEANCES, CONVENTIONS, PARTENAIRES, ENGAGEMENTS, INDICATEURS],
  // Issouf ne voit ni l'administration ni la création de convention (critère d'US-02).
  RESPONSABLE_SUIVI: [ENGAGEMENTS, CONVENTIONS, PARTENAIRES],
  JURISTE: [CONVENTIONS, PARTENAIRES],
  // Mariam : seul le menu Indicateurs est visible (maquette M5).
  DIRECTION: [INDICATEURS],
  ADMINISTRATEUR: [ADMINISTRATION],
}

export function pageAccueil(profil: Profil): string {
  return MENUS[profil][0].chemin
}

/** Vrai si le profil peut ouvrir ce chemin (y compris ses sous-pages, ex. /conventions/3). */
export function peutOuvrir(profil: Profil, chemin: string): boolean {
  if (/^\/conventions\/\d+\/modifier$/.test(chemin) && !peutCreerConvention(profil)) return false
  // Le formulaire de création est réservé au gestionnaire, même par adresse directe (US-02).
  if (chemin === '/conventions/nouvelle' && !peutCreerConvention(profil)) return false
  if (chemin === '/partenaires/nouveau' && !peutCreerConvention(profil)) return false
  return MENUS[profil].some((m) => chemin === m.chemin || chemin.startsWith(`${m.chemin}/`))
}

/** Seul le gestionnaire crée ou modifie une convention ou un partenaire (contrat d'API, L2 4.1). */
export function peutCreerConvention(profil: Profil): boolean {
  return profil === 'GESTIONNAIRE'
}

/** Export CSV de la liste (US-13) : les profils que GET /api/conventions/export accepte. */
export function peutExporterConventions(profil: Profil): boolean {
  return profil === 'GESTIONNAIRE' || profil === 'RESPONSABLE_SUIVI' || profil === 'JURISTE'
}
