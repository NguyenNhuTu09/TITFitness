import { createContext, useContext } from 'react'

export const AuthContext = createContext(null)

/** { user, loading, login, register, logout, reloadUser } from AuthContextProvider. */
export const useAuth = () => useContext(AuthContext)
