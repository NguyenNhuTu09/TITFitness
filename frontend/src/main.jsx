import React from 'react'
import './styles/index.css'
import 'bootstrap' // old pages still open dropdowns and modals via data-bs-* attributes
import ReactDOM from 'react-dom/client'
import { QueryClientProvider } from '@tanstack/react-query'
import App from './App.jsx'
import { queryClient } from './api/queryClient'
import { AuthContextProvider } from './Context/AuthContext'
import { ThemeProvider } from './theme/ThemeProvider'
import { ToastProvider } from './ui'
import { mockPhases } from './mocks/phases'

// VITE_MOCK_SOCIAL=1,2 answers the social endpoints of those phases in the browser (MSW) until the backend has them.
const mocks = import.meta.env.VITE_MOCK_SOCIAL && mockPhases.length > 0
  ? import('./mocks/browser').then(({ startMocks }) => startMocks(mockPhases)).catch((error) => console.error('[mock]', error))
  : Promise.resolve()

mocks.then(() => ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <AuthContextProvider>
          <ToastProvider>
            <App />
          </ToastProvider>
        </AuthContextProvider>
      </QueryClientProvider>
    </ThemeProvider>
  </React.StrictMode>,
))
