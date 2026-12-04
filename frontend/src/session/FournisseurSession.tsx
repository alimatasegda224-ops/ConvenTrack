/**
 * Garde l'utilisateur connecté pour toute l'interface.
 * Le jeton de session reste dans un cookie httpOnly posé par l'API (ADR-01) : le navigateur
 * ne le lit jamais. On ne garde ici que le profil, pour afficher les bons menus.
 */
import { useState, type ReactNode } from 'react'
import * as api from '../api/client'
import type { Utilisateur } from '../api/types'
import { ContexteSession } from './contexte'

const CLE = 'conventrack.utilisateur'

function lireUtilisateurMemorise(): Utilisateur | null {
  const brut = sessionStorage.getItem(CLE)
  return brut ? (JSON.parse(brut) as Utilisateur) : null
}

export function FournisseurSession({ children }: { children: ReactNode }) {
  const [utilisateur, setUtilisateur] = useState<Utilisateur | null>(lireUtilisateurMemorise)

  async function connecter(identifiant: string, motDePasse: string) {
    const u = await api.connecter(identifiant, motDePasse)
    sessionStorage.setItem(CLE, JSON.stringify(u))
    setUtilisateur(u)
    return u
  }

  async function deconnecter() {
    await api.deconnecter().catch(() => undefined) // on sort même si l'API ne répond pas
    sessionStorage.removeItem(CLE)
    setUtilisateur(null)
  }

  return (
    <ContexteSession.Provider value={{ utilisateur, connecter, deconnecter }}>
      {children}
    </ContexteSession.Provider>
  )
}
