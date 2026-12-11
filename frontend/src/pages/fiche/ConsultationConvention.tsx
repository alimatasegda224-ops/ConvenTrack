/**
 * Fiche d'une convention existante et versions de son PDF (US-05).
 * Critère d'US-05 : une nouvelle version peut devenir la référence ; l'ancienne est conservée
 * et ne peut pas être supprimée (aucun bouton de suppression) ; un fichier non PDF est refusé.
 */
import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router'
import {
  adresseVersion,
  changerStatut,
  deposerVersion,
  designerReference,
  ErreurAppel,
  lireConvention,
  listerResponsables,
  modifierConfidentialite,
} from '../../api/client'
import type { Convention, StatutConvention, Utilisateur } from '../../api/types'
import { BadgeStatut } from '../../composants/BadgeStatut'
import { Alerte, Cadenas, Coche, Pdf, Triangle } from '../../composants/Icones'
import { ZoneDepotPdf } from '../../composants/ZoneDepotPdf'
import { LIBELLES_STATUT } from '../../composants/libelles'
import { ACTIONS_STATUT, TRANSITIONS } from '../../outils/circuit'
import { aujourdhui, dateFr, joursEntre } from '../../outils/dates'
import { peutCreerConvention } from '../../session/droits'
import { useSession } from '../../session/useSession'

export function ConsultationConvention({ id }: { id: number }) {
  const { utilisateur } = useSession()
  const etat = useLocation().state as {
    creee?: boolean
    modifiee?: boolean
    retour?: { chemin: string; libelle: string }
  } | null
  // Bandeau d'arrivée (création, modification) : retiré dès la première action sur la fiche,
  // sinon il resterait au-dessus du message de cette action.
  const [arrivee, setArrivee] = useState(true)
  const creee = arrivee && Boolean(etat?.creee)
  const modifiee = arrivee && Boolean(etat?.modifiee)
  // Ouverte depuis une fiche partenaire : on propose d'y revenir, avec ses filtres.
  const retour = etat?.retour
  const [convention, setConvention] = useState<Convention | null>(null)
  const [responsables, setResponsables] = useState<Utilisateur[]>([])
  const [erreur, setErreur] = useState<string | null>(null)
  const [nouveauPdf, setNouveauPdf] = useState<File | null>(null)
  const [messageStatut, setMessageStatut] = useState<{ ok: boolean; texte: string } | null>(null)
  const [aConfirmer, setAConfirmer] = useState<StatutConvention | null>(null)
  const [confidentialiteAConfirmer, setConfidentialiteAConfirmer] = useState(false)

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
      <section className="pile">
        <h1>Fiche convention</h1>
        <p className="message-erreur" role="alert">
          {erreur}
        </p>
        <Link to="/conventions">← Retour à la liste</Link>
      </section>
    )
  }
  if (!convention || !utilisateur) return <p className="chargement">Chargement de la fiche…</p>

  const gestionnaire = peutCreerConvention(utilisateur.profil)
  const responsable = responsables.find((r) => r.id === convention.responsableSuiviId)
  const versions = convention.versions ?? []

  async function ajouterVersion() {
    if (!nouveauPdf) return
    await deposerVersion(id, nouveauPdf)
    setNouveauPdf(null)
    setMessageStatut(null)
    setArrivee(false)
    recharger()
  }

  async function passerA(statut: StatutConvention) {
    setAConfirmer(null)
    setArrivee(false)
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

  async function basculerConfidentialite() {
    if (!convention) return
    setConfidentialiteAConfirmer(false)
    setArrivee(false)
    try {
      const c = await modifierConfidentialite(id, !convention.confidentielle)
      setConvention(c)
      setMessageStatut({
        ok: true,
        texte: c.confidentielle
          ? 'Convention marquée confidentielle.'
          : 'La convention n’est plus confidentielle.',
      })
    } catch (e) {
      setMessageStatut({
        ok: false,
        texte: e instanceof Error ? e.message : 'Le changement de confidentialité a échoué.',
      })
    }
  }

  async function rendreReference(numero: number) {
    await designerReference(id, numero)
    setArrivee(false)
    recharger()
  }

  const jour = aujourdhui()
  const ecart = joursEntre(jour, convention.dateFin)
  const pays = [...new Set(convention.partenaires.map((p) => p.pays))].join(', ')

  return (
    <section className="fiche">
      <nav className="fil-ariane" aria-label="Fil d'Ariane">
        {retour ? (
          <Link to={retour.chemin}>← {retour.libelle}</Link>
        ) : (
          <Link to="/conventions">← Conventions</Link>
        )}
        <span aria-hidden="true">›</span>
        <span>{convention.reference}</span>
      </nav>

      <div className="entete-fiche">
        <div>
          <h1 className="surtitre-page">Fiche convention</h1>
          <p className="reference">
            <span className="code">{convention.reference}</span>
            <BadgeStatut statut={convention.statut} />
          </p>
          <h2>
            {convention.confidentielle && <Cadenas taille={20} />}
            {convention.intitule}
          </h2>
          <p className="partenaires-fiche">
            {convention.partenaires.map((p) => p.nom).join(', ')}
            {pays && ` · ${pays}`}
          </p>
        </div>

        {gestionnaire && (
          <section className="actions-fiche" aria-labelledby="titre-circuit">
            <Link className="bouton-tertiaire" to={`/conventions/${id}/modifier`}>
              Modifier la fiche
            </Link>
            <button
              type="button"
              className="bouton-tertiaire"
              onClick={() => {
                setAConfirmer(null)
                setConfidentialiteAConfirmer(true)
              }}
            >
              {convention.confidentielle ? 'Lever la confidentialité' : 'Rendre confidentielle'}
            </button>
            {suivants.length > 0 && (
              <h2 id="titre-circuit" className="visuellement-cache">
                Circuit de la convention
              </h2>
            )}
            {suivants
              .filter((s) => s === 'RESILIEE')
              .map((s) => (
                <button
                  key={s}
                  type="button"
                  className="bouton-secondaire"
                  onClick={() => {
                    setConfidentialiteAConfirmer(false)
                    setAConfirmer(s)
                  }}
                >
                  {ACTIONS_STATUT[s]}
                </button>
              ))}
            {convention.statut === 'A_RENOUVELER' && (
              <Link to="/echeances" state={{ selection: convention.id }} className="bouton">
                Renouveler par avenant
              </Link>
            )}
            {suivants
              .filter((s) => s !== 'RESILIEE')
              .map((s) => (
                <button
                  key={s}
                  type="button"
                  className={s === 'BROUILLON' ? 'bouton-secondaire' : 'bouton'}
                  onClick={() => void passerA(s)}
                >
                  {ACTIONS_STATUT[s]}
                </button>
              ))}
          </section>
        )}
      </div>

      {creee && (
        <p className="message-succes" role="status">
          <Coche />
          Convention créée au statut « Brouillon ». Déposez le PDF signé puis soumettez-la à
          validation.
        </p>
      )}
      {modifiee && (
        <p className="message-succes" role="status">
          <Coche />
          Les modifications de la convention ont été enregistrées.
        </p>
      )}

      {confidentialiteAConfirmer && (
        <div className="confirmation">
          <span>
            {convention.confidentielle
              ? 'Lever la confidentialité ? Les juristes pourront de nouveau la consulter.'
              : 'Rendre la convention confidentielle ? Elle restera comptée dans les indicateurs, mais ne sera plus détaillée : seuls les gestionnaires et son responsable de suivi la verront.'}
          </span>
          <button
            type="button"
            className="bouton-tertiaire"
            onClick={() => setConfidentialiteAConfirmer(false)}
          >
            Annuler
          </button>
          <button type="button" className="bouton" onClick={() => void basculerConfidentialite()}>
            Confirmer
          </button>
        </div>
      )}
      {aConfirmer && (
        <div className="confirmation">
          <span>
            Confirmer : {ACTIONS_STATUT[aConfirmer]?.toLowerCase()} ? Ce changement est définitif.
          </span>
          <button type="button" className="bouton-tertiaire" onClick={() => setAConfirmer(null)}>
            Annuler
          </button>
          <button
            type="button"
            className="bouton bouton-danger"
            onClick={() => void passerA(aConfirmer)}
          >
            Confirmer
          </button>
        </div>
      )}
      {messageStatut && (
        <p
          className={messageStatut.ok ? 'message-succes' : 'message-erreur'}
          role={messageStatut.ok ? 'status' : 'alert'}
        >
          {messageStatut.ok ? <Coche /> : <Alerte />}
          {messageStatut.texte}
        </p>
      )}

      <BandeauEtat convention={convention} ecart={ecart} />

      <Cycle convention={convention} />

      <div className="deux-colonnes">
        <div className="carte">
          <h2>Informations</h2>
          <dl className="details">
            <div>
              <dt>Type</dt>
              <dd>{convention.type}</dd>
            </div>
            <div>
              <dt>Responsable de suivi</dt>
              <dd>{responsable ? `${responsable.prenom} ${responsable.nom}` : '—'}</dd>
            </div>
            <div className="pleine-largeur">
              <dt>Objet</dt>
              <dd>{convention.objet || '—'}</dd>
            </div>
            <div className="pleine-largeur">
              <dt>Partenaire(s)</dt>
              <dd>{convention.partenaires.map((p) => p.nom).join(', ')}</dd>
            </div>
            <div>
              <dt>Date de signature</dt>
              <dd>{dateFr(convention.dateSignature) || 'Non fixée'}</dd>
            </div>
            <div>
              <dt>Date d'effet</dt>
              <dd>{dateFr(convention.dateEffet)}</dd>
            </div>
            <div>
              <dt>Durée</dt>
              <dd>{convention.dureeMois ? `${convention.dureeMois} mois` : '—'}</dd>
            </div>
            <div>
              <dt>Date de fin</dt>
              <dd>{dateFr(convention.dateFin) || 'Non fixée'}</dd>
            </div>
            <div>
              <dt>Tacite reconduction</dt>
              <dd>{convention.taciteReconduction ? 'Oui' : 'Non'}</dd>
            </div>
          </dl>
        </div>

        <div className="carte documents">
          <h2>Documents</h2>
          {versions.length === 0 ? (
            <p className="discret">
              Aucun PDF déposé.
              {gestionnaire && ' Déposez la convention signée ci-dessous.'}
            </p>
          ) : (
            <table>
              <caption className="visuellement-cache">Versions du PDF</caption>
              <thead>
                <tr>
                  <th scope="col">Fichier</th>
                  <th scope="col">Référence</th>
                </tr>
              </thead>
              <tbody>
                {versions.map((v) => (
                  <tr key={v.numero} className={v.estReference ? 'reference' : undefined}>
                    <td>
                      <a
                        className="nom-fichier"
                        href={adresseVersion(id, v.numero)}
                        download={v.nomFichier}
                        title={`Télécharger ${v.nomFichier} (version ${v.numero})`}
                      >
                        <Pdf />
                        <span>{v.nomFichier}</span>
                      </a>
                      <span className="discret">
                        v{v.numero} · déposée le {dateFr(v.dateDepot)}
                      </span>
                    </td>
                    <td>
                      {v.estReference ? (
                        <strong className="badge badge-fort">Version de référence</strong>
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
          <p className="discret aide-champ">
            Les versions précédentes sont conservées et ne peuvent pas être supprimées (RG-08).
          </p>

          {gestionnaire && (
            <div className="bandeau-pdf">
              <ZoneDepotPdf
                fichier={nouveauPdf}
                onChange={setNouveauPdf}
                libelle="Déposer une nouvelle version ici ou"
              />
              <button
                type="button"
                className="bouton-secondaire"
                disabled={!nouveauPdf}
                onClick={ajouterVersion}
              >
                Déposer la version
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

/** Bandeau d'état : la situation et ce qu'il faut faire. */
function BandeauEtat({ convention: c, ecart }: { convention: Convention; ecart: number }) {
  let texte: ReactNode = null
  if (c.statut === 'A_RENOUVELER') {
    texte = (
      <>
        <strong>
          Fin le {dateFr(c.dateFin)}, dans {ecart} jour{ecart > 1 ? 's' : ''}.
        </strong>{' '}
        {c.taciteReconduction
          ? 'Tacite reconduction : sans action, elle sera prolongée de sa durée initiale.'
          : 'Pas de tacite reconduction : sans avenant signé, elle passera en « Expirée » le lendemain.'}
      </>
    )
  } else if (c.statut === 'BROUILLON') {
    texte = 'Brouillon : vérifiez les informations, déposez le PDF puis soumettez-la à validation.'
  } else if (c.statut === 'EN_VALIDATION') {
    texte =
      'En validation : une fois la convention signée, déposez le PDF signé puis enregistrez la signature (RG-03).'
  }
  if (!texte) return null
  return (
    <p className="bandeau-etat">
      <Triangle />
      <span>{texte}</span>
    </p>
  )
}

const ETAPES: { statut: StatutConvention; libelle: string }[] = [
  { statut: 'BROUILLON', libelle: 'Brouillon' },
  { statut: 'EN_VALIDATION', libelle: 'En validation' },
  { statut: 'ACTIVE', libelle: 'Active' },
]

/**
 * Frise du cycle de vie (RG-04) : Brouillon → En validation → Active → fin de vie.
 * La dernière étape dépend du statut : À renouveler, Expirée ou Résiliée.
 */
function Cycle({ convention: c }: { convention: Convention }) {
  const fin: StatutConvention = ['A_RENOUVELER', 'EXPIREE', 'RESILIEE'].includes(c.statut)
    ? c.statut
    : 'EXPIREE'
  const etapes = [...ETAPES, { statut: fin, libelle: LIBELLES_STATUT[fin] }]
  const rang = etapes.findIndex((e) => e.statut === c.statut)
  const precisions: Partial<Record<StatutConvention, string>> = {
    ACTIVE: c.dateSignature
      ? `Signée le ${dateFr(c.dateSignature)}`
      : `Effet le ${dateFr(c.dateEffet)}`,
    A_RENOUVELER: `Fin le ${dateFr(c.dateFin)}`,
    EXPIREE: c.dateFin ? `Fin le ${dateFr(c.dateFin)}` : undefined,
  }
  return (
    <ol className="cycle" aria-label="Cycle de vie de la convention">
      {etapes.map((e, i) => {
        const etat = i < rang ? 'franchie' : i === rang ? 'courante' : 'a-venir'
        return (
          <li key={e.statut} className={etat} aria-current={i === rang ? 'step' : undefined}>
            <span className="jalon">{etat === 'franchie' && <Coche taille={18} />}</span>
            <span className="nom-etape">{e.libelle}</span>
            {precisions[e.statut] && <span>{precisions[e.statut]}</span>}
          </li>
        )
      })}
    </ol>
  )
}
