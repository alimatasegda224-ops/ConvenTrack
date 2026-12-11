/**
 * Partenaires (US-03, US-16) : /partenaires/nouveau ouvre le formulaire d'enregistrement ;
 * /partenaires/{id} ouvre la fiche et les conventions du partenaire.
 * Les deux s'affichent à droite de la liste (vue partagée).
 */
import { useParams } from 'react-router'
import { ConsultationPartenaire } from './partenaires/ConsultationPartenaire'
import { FormulairePartenaire } from './partenaires/FormulairePartenaire'
import { ListePartenaires } from './partenaires/ListePartenaires'

export function FichePartenaire() {
  const { id } = useParams()
  if (id === 'nouveau') {
    return (
      <ListePartenaires>
        <FormulairePartenaire />
      </ListePartenaires>
    )
  }
  const numero = Number(id)
  if (!Number.isInteger(numero)) {
    return <p role="alert">Adresse de partenaire invalide.</p>
  }
  return (
    <ListePartenaires choisiId={numero}>
      <ConsultationPartenaire key={numero} id={numero} />
    </ListePartenaires>
  )
}
