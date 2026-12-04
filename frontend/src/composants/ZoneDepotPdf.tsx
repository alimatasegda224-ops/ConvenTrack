/**
 * Zone de dépôt du PDF (maquette M2, repère 1) : glisser-déposer ou « parcourir ».
 * Un fichier qui n'est pas un PDF, ou de plus de 10 Mo, est refusé (critère d'US-05).
 */
import { useId, useState, type DragEvent } from 'react'
import { erreurFichierPdf, tailleLisible } from '../outils/pdf'

interface Props {
  fichier: File | null
  onChange: (fichier: File | null) => void
  libelle?: string
}

export function ZoneDepotPdf({
  fichier,
  onChange,
  libelle = 'Déposer le PDF signé ici ou',
}: Props) {
  const idChamp = useId()
  const [erreur, setErreur] = useState<string | null>(null)
  const [survol, setSurvol] = useState(false)

  function choisir(f: File | undefined) {
    if (!f) return
    const probleme = erreurFichierPdf(f)
    setErreur(probleme)
    onChange(probleme ? null : f)
  }

  function deposer(e: DragEvent) {
    e.preventDefault()
    setSurvol(false)
    choisir(e.dataTransfer.files[0])
  }

  return (
    <div>
      <div
        className={`zone-depot${survol ? ' survol' : ''}`}
        onDragOver={(e) => {
          e.preventDefault()
          setSurvol(true)
        }}
        onDragLeave={() => setSurvol(false)}
        onDrop={deposer}
      >
        <span>
          {libelle}{' '}
          <label htmlFor={idChamp} className="lien">
            parcourir
          </label>
        </span>
        <input
          id={idChamp}
          type="file"
          accept="application/pdf,.pdf"
          aria-label="Fichier PDF"
          className="visuellement-cache"
          onChange={(e) => choisir(e.target.files?.[0])}
        />
        {fichier && (
          <strong>
            {fichier.name} <span className="discret">({tailleLisible(fichier.size)})</span>
          </strong>
        )}
      </div>
      {erreur && (
        <p className="message-erreur" role="alert">
          {erreur}
        </p>
      )}
    </div>
  )
}
