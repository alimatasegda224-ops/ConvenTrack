/**
 * Garde l'utilisateur connecté pour toute l'interface.
 * Le jeton de session reste dans un cookie httpOnly posé par l'API (ADR-01) : le navigateur
 * ne le lit jamais. On ne garde ici que le profil, pour afficher les bons menus.
 * Au démarrage, GET /api/auth/session confirme ce profil auprès de l'API : un cookie expiré
 * (401) renvoie à la connexion au lieu de laisser l'écran croire l'utilisateur connecté.
 * Ensuite, tout 401 reçu par le client HTTP (session expirée en cours de navigation) fait de même.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react'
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
  const [sessionExpiree, setSessionExpiree] = useState(false)

  // Une connexion faite pendant la vérification l'emporte sur sa réponse.
  const connexionPendantVerification = useRef(false)

  useEffect(() => {
    let actif = true
    api
      .lireSession()
      .then((u) => {
        if (!actif || connexionPendantVerification.current) return
        sessionStorage.setItem(CLE, JSON.stringify(u))
        setUtilisateur(u)
      })
      .catch((e: unknown) => {
        // 401 ou 403 : la session n'existe plus. Une panne réseau ne déconnecte pas.
        if (!actif || connexionPendantVerification.current) return
        if (!(e instanceof api.ErreurAppel) || (e.statut !== 401 && e.statut !== 403)) return
        sessionStorage.removeItem(CLE)
        setUtilisateur(null)
      })
    return () => {
      actif = false
    }
  }, [])

  useEffect(() => {
    api.surSessionExpiree(() => {
      sessionStorage.removeItem(CLE)
      setUtilisateur(null)
      setSessionExpiree(true)
    })
    return () => api.surSessionExpiree(null)
  }, [])

  async function connecter(identifiant: string, motDePasse: string) {
    const u = await api.connecter(identifiant, motDePasse)
    connexionPendantVerification.current = true
    setSessionExpiree(false)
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
    <ContexteSession.Provider value={{ utilisateur, sessionExpiree, connecter, deconnecter }}>
      {children}
    </ContexteSession.Provider>
  )
}
