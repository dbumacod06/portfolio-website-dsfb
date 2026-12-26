import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/marcellus'
import '@fontsource/noto-sans-tagalog/tagalog-400.css'
import '@fontsource-variable/hanken-grotesk'
import './hexcore/hexcore.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
