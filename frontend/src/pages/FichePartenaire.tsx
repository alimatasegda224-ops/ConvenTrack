/**
 * Partenaires (US-03, US-16) : /partenaires/nouveau ouvre le formulaire d'enregistrement ;
 * /partenaires/{id} ouvre la fiche et les conventions du partenaire.
 */
import { useParams } from 'react-router'
import { ConsultationPartenaire } from './partenaires/ConsultationPartenaire'
import { FormulairePartenaire } from './partenaires/FormulairePartenaire'

export function FichePartenaire() {
  const { id } = useParams()
  if (id === 'nouveau') return <FormulairePartenaire />
  const numero = Number(id)
  if (!Number.isInteger(numero)) {
    return <p role="alert">Adresse de partenaire invalide.</p>
  }
  return <ConsultationPartenaire key={numero} id={numero} />
}
