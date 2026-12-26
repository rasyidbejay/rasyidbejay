import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './styles/tokens.css'
import './styles/base.css'
import './styles/chrome.css'
import './styles/components.css'
import './styles/pages.css'
import './styles/case.css'
import './styles/services.css'
import './styles/home.css'
import App from './App.jsx'

if (window.location.hash.startsWith('#/')) {
  window.history.replaceState(null, '', window.location.hash.slice(1) || '/')
}

// The built pages already hold their text for search engines. From here React takes over.
document.documentElement.classList.add('is-live')

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
)
