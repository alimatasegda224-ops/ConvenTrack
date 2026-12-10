/** Adaptateur de test : le jeu de démonstration canonique est conservé côté backend. */
import jeu from '../../../../backend/scripts/donnees_fictives.json'
import type {
  Activite,
  Convention,
  Engagement,
  MetadonneesProposees,
  Partenaire,
  Utilisateur,
  VersionDocument,
} from '../../api/types'

export const PARTENAIRES_FICTIFS = jeu.partenaires as Partenaire[]
export const CONVENTIONS_FICTIVES = jeu.conventions as Convention[]
export const COMPTES_FICTIFS = jeu.comptes as (Utilisateur & { actif: boolean })[]
export const MOT_DE_PASSE_DEMO = jeu.motDePasseDemo
export const RESPONSABLES_FICTIFS = COMPTES_FICTIFS.filter(
  (compte) => compte.profil === 'RESPONSABLE_SUIVI' && compte.actif,
)
export const VERSIONS_FICTIVES = jeu.versions as unknown as Record<number, VersionDocument[]>
export const PARAMETRES_FICTIFS = jeu.parametres
export const ENGAGEMENTS_FICTIFS = jeu.engagements as Engagement[]
export const ACTIVITES_FICTIVES = jeu.activites as Activite[]

/** Proposition déterministe utilisée uniquement par les scénarios frontend de préremplissage IA. */
export const PROPOSITION_IA_DEMO: MetadonneesProposees = {
  reference: { valeur: 'CONV-2026-007', extrait: 'Convention n° CONV-2026-007' },
  dateSignature: { valeur: '2026-03-12', extrait: 'Fait à Ouagadougou, le 12 mars 2026' },
  dateEffet: { valeur: '2026-04-01', extrait: 'prend effet le 1er avril 2026' },
  dureeMois: { valeur: 36, extrait: 'pour une durée de trois (3) ans' },
  dateFin: { valeur: '2029-04-01', extrait: null },
  objet: {
    valeur: "Échange d'étudiants de master pendant un semestre",
    extrait: "Article 1 – Objet : échange d'étudiants de master pendant un semestre",
  },
  partenaire: {
    valeur: 'Université Alpha (fictif)',
    extrait: "Entre l'Institut 2iE et l'Université Alpha",
  },
  intitule: {
    valeur: "Convention d'échange d'étudiants",
    extrait: "CONVENTION D'ÉCHANGE D'ÉTUDIANTS",
  },
  typeConvention: { valeur: 'Mobilité', extrait: "échange d'étudiants de master" },
  taciteReconduction: { valeur: true, extrait: 'renouvelée par tacite reconduction' },
  responsableSuivi: { valeur: 'Issouf Sawadogo', extrait: 'suivi assuré par Issouf Sawadogo' },
  avertissements: [],
}
