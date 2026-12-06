/**
 * Fiche d'une convention existante et versions de son PDF (US-05).
 * Critère d'US-05 : une nouvelle version peut devenir la référence ; l'ancienne est conservée
 * et ne peut pas être supprimée (aucun bouton de suppression) ; un fichier non PDF est refusé.
 */
import { useCallback, useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router'
import {
  changerStatut,
  deposerVersion,
  designerReference,
  ErreurAppel,
  lireConvention,
  listerResponsables,
} from '../../api/client'
import type { Convention, StatutConvention, Utilisateur } from '../../api/types'
import { BadgeStatut } from '../../composants/BadgeStatut'
import { ZoneDepotPdf } from '../../composants/ZoneDepotPdf'
import { LIBELLES_STATUT } from '../../composants/libelles'
import { ACTIONS_STATUT, TRANSITIONS } from '../../outils/circuit'
import { dateFr } from '../../outils/dates'
import { peutCreerConvention } from '../../session/droits'
import { useSession } from '../../session/useSession'

export function ConsultationConvention({ id }: { id: number }) {
  const { utilisateur } = useSession()
  const creee = Boolean((useLocation().state as { creee?: boolean } | null)?.creee)
  const modifiee = Boolean((useLocation().state as { modifiee?: boolean } | null)?.modifiee)
  const [convention, setConvention] = useState<Convention | null>(null)
  const [responsables, setResponsables] = useState<Utilisateur[]>([])
  const [erreur, setErreur] = useState<string | null>(null)
  const [nouveauPdf, setNouveauPdf] = useState<File | null>(null)
  const [messageStatut, setMessageStatut] = useState<{ ok: boolean; texte: string } | null>(null)
  const [aConfirmer, setAConfirmer] = useState<StatutConvention | null>(null)

  const recharger = useCallback(() => {
    lireConvention(id)
      .then((c) => {
        setConvention(c)
        setErreur(null)
      })
      .catch((e: Error) =>
        setErreur(e instanceof ErreurAppel && e.statut === 403 ? 'Accès refusé.' : e.message),
      )
  }, [id])

  useEffect(() => {
    recharger()
    listerResponsables()
      .then(setResponsables)
      .catch(() => setResponsables([]))
  }, [recharger])

  if (erreur) {
    return (
      <section>
        <h1>Fiche convention</h1>
        <p className="message-erreur" role="alert">
          {erreur}
        </p>
        <Link to="/conventions">← Retour à la liste</Link>
      </section>
    )
  }
  if (!convention || !utilisateur) return <p>Chargement…</p>

  const gestionnaire = peutCreerConvention(utilisateur.profil)
  const responsable = responsables.find((r) => r.id === convention.responsableSuiviId)
  const versions = convention.versions ?? []

  async function ajouterVersion() {
    if (!nouveauPdf) return
    await deposerVersion(id, nouveauPdf)
    setNouveauPdf(null)
    setMessageStatut(null)
    recharger()
  }

  async function passerA(statut: StatutConvention) {
    setAConfirmer(null)
    try {
      const c = await changerStatut(id, statut)
      setConvention(c)
      setMessageStatut({ ok: true, texte: `Statut changé : « ${LIBELLES_STATUT[c.statut]} ».` })
    } catch (e) {
      setMessageStatut({
        ok: false,
        texte: e instanceof Error ? e.message : 'Le changement de statut a échoué.',
      })
    }
  }

  const suivants = TRANSITIONS[convention.statut]

  async function rendreReference(numero: number) {
    await designerReference(id, numero)
    recharger()
  }

  return (
    <section>
      <Link to="/conventions">← Conventions</Link>
      <div className="titre-page">
        <h1>Fiche convention</h1>
        <BadgeStatut statut={convention.statut} />
      </div>
      {creee && (
        <p className="message-succes" role="status">
          Convention créée au statut « Brouillon ». Déposez le PDF signé puis soumettez-la à
          validation.
        </p>
      )}
      {modifiee && (
        <p className="message-succes" role="status">
          Les modifications de la convention ont été enregistrées.
        </p>
      )}
      <h2>
        {convention.confidentielle && (
          <span role="img" aria-label="Confidentielle" title="Confidentielle">
            🔒{' '}
          </span>
        )}
        {convention.reference} · {convention.intitule}
      </h2>
      {gestionnaire && (
        <p>
          <Link className="bouton-secondaire" to={`/conventions/${id}/modifier`}>
            Modifier la fiche
          </Link>
        </p>
      )}

      <dl className="details">
        <dt>Partenaire(s)</dt>
        <dd>{convention.partenaires.map((p) => p.nom).join(', ')}</dd>
        <dt>Type</dt>
        <dd>{convention.type}</dd>
        <dt>Objet</dt>
        <dd>{convention.objet || '—'}</dd>
        <dt>Responsable de suivi</dt>
        <dd>{responsable ? `${responsable.prenom} ${responsable.nom}` : '—'}</dd>
        <dt>Date de signature</dt>
        <dd>{dateFr(convention.dateSignature) || '—'}</dd>
        <dt>Date d'effet</dt>
        <dd>{dateFr(convention.dateEffet)}</dd>
        <dt>Durée</dt>
        <dd>{convention.dureeMois ? `${convention.dureeMois} mois` : '—'}</dd>
        <dt>Date de fin</dt>
        <dd>{dateFr(convention.dateFin)}</dd>
        <dt>Tacite reconduction</dt>
        <dd>{convention.taciteReconduction ? 'Oui' : 'Non'}</dd>
      </dl>

      {gestionnaire && suivants.length > 0 && (
        <div className="encart">
          <h2>Circuit de la convention</h2>
          <p className="discret">
            Brouillon → En validation → Active ; une convention active peut être résiliée (RG-04).
            Le passage à « Active » demande le PDF signé (RG-03).
          </p>
          {aConfirmer ? (
            <div className="actions">
              <span>
                Confirmer : {ACTIONS_STATUT[aConfirmer]?.toLowerCase()} ? Ce changement est
                définitif.
              </span>
              <button
                type="button"
                className="bouton-secondaire"
                onClick={() => setAConfirmer(null)}
              >
                Annuler
              </button>
              <button type="button" className="bouton" onClick={() => void passerA(aConfirmer)}>
                Confirmer
              </button>
            </div>
          ) : (
            <div className="actions">
              {suivants.map((s) => (
                <button
                  key={s}
                  type="button"
                  className={s === 'RESILIEE' ? 'bouton-secondaire' : 'bouton'}
                  onClick={() => (s === 'RESILIEE' ? setAConfirmer(s) : void passerA(s))}
                >
                  {ACTIONS_STATUT[s]}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
      {messageStatut && (
        <p
          className={messageStatut.ok ? 'message-succes' : 'message-erreur'}
          role={messageStatut.ok ? 'status' : 'alert'}
        >
          {messageStatut.texte}
        </p>
      )}

      <h2>Documents</h2>
      {versions.length === 0 ? (
        <p>Aucun PDF déposé.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Version</th>
              <th>Fichier</th>
              <th>Déposée le</th>
              <th>Référence</th>
            </tr>
          </thead>
          <tbody>
            {versions.map((v) => (
              <tr key={v.numero}>
                <td>{v.numero}</td>
                <td>{v.nomFichier}</td>
                <td>{dateFr(v.dateDepot)}</td>
                <td>
                  {v.estReference ? (
                    <strong>Version de référence</strong>
                  ) : (
                    gestionnaire && (
                      <button
                        type="button"
                        className="bouton-secondaire"
                        onClick={() => rendreReference(v.numero)}
                      >
                        Désigner comme référence (v{v.numero})
                      </button>
                    )
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <p className="discret">
        Les versions précédentes sont conservées et ne peuvent pas être supprimées (RG-08).
      </p>

      {gestionnaire && (
        <div className="bandeau-pdf">
          <ZoneDepotPdf
            fichier={nouveauPdf}
            onChange={setNouveauPdf}
            libelle="Déposer une nouvelle version ici ou"
          />
          <button type="button" className="bouton" disabled={!nouveauPdf} onClick={ajouterVersion}>
            Déposer la version
          </button>
        </div>
      )}
    </section>
  )
}
