// Polices de la charte, servies avec l'application (aucun appel à un service externe).
import '@fontsource-variable/inter'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import App from './App'
import { appliquerThemeMemorise } from './composants/theme'
import './index.css'
import { FournisseurSession } from './session/FournisseurSession'

appliquerThemeMemorise()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <FournisseurSession>
        <App />
      </FournisseurSession>
    </BrowserRouter>
  </StrictMode>,
)
