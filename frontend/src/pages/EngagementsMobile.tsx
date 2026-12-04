/**
 * Maquette M4 : engagements sur téléphone (US-12, US-14), écran d'Issouf, responsable de suivi.
 * /engagements liste ses conventions ; /engagements/{id} ouvre leur suivi.
 * Une colonne, gros boutons, pages légères pour la 3G/4G (ENF-05, 360 px).
 */
import { useParams } from 'react-router'
import { ListeSuivi } from './engagements/ListeSuivi'
import { SuiviConvention } from './engagements/SuiviConvention'

export function EngagementsMobile() {
  const { id } = useParams()
  if (id === undefined) return <ListeSuivi />
  const numero = Number(id)
  if (!Number.isInteger(numero)) return <p role="alert">Adresse de convention invalide.</p>
  return <SuiviConvention key={numero} id={numero} />
}
