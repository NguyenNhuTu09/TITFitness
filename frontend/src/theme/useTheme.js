import { createContext, useContext } from 'react'

export const ThemeContext = createContext(null)

/** { theme: 'light' | 'dark' | 'system', resolved: 'light' | 'dark', setTheme } */
export const useTheme = () => useContext(ThemeContext)
