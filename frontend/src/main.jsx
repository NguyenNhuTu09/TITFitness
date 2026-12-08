import React from 'react'
import 'bootstrap/dist/css/bootstrap.min.css'
import 'bootstrap' // dropdowns and modals via data-bs-* attributes
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import { AuthContextProvider } from './Context/AuthContext'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AuthContextProvider>
      <App />
    </AuthContextProvider>
  </React.StrictMode>,
)
