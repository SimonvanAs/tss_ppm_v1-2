import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { AuthProvider } from './contexts/AuthContext'
import { OpCoProvider } from './contexts/OpCoContext'
import './index.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AuthProvider>
      <OpCoProvider>
        <App />
      </OpCoProvider>
    </AuthProvider>
  </StrictMode>,
)
