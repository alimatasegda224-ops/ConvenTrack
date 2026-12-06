/**
 * Maquette M2 : /conventions/nouvelle ouvre le formulaire de création (US-04, US-09) ;
 * /conventions/{id} ouvre la fiche et les versions du PDF (US-05).
 */
import { useParams } from 'react-router'
import { ConsultationConvention } from './fiche/ConsultationConvention'
import { FormulaireConvention } from './fiche/FormulaireConvention'

export function FicheConvention({ mode }: { mode?: 'modifier' } = {}) {
  const { id } = useParams()
  if (mode === 'modifier') {
    const numero = Number(id)
    if (!Number.isInteger(numero)) return <p role="alert">Adresse de convention invalide.</p>
    return <FormulaireConvention key={numero} id={numero} />
  }
  if (id === 'nouvelle') return <FormulaireConvention />
  const numero = Number(id)
  if (!Number.isInteger(numero)) {
    return <p role="alert">Adresse de convention invalide.</p>
  }
  return <ConsultationConvention key={numero} id={numero} />
}
