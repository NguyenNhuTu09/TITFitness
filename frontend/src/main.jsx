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

ReactDOM.createRoot(document.getElementById('root')).render(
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
)
