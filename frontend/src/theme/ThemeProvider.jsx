import { useCallback, useEffect, useMemo, useState } from 'react'
import { ThemeContext } from './useTheme'

const STORAGE_KEY = 'tf-theme'
const media = () => window.matchMedia('(prefers-color-scheme: dark)')

const resolve = (theme) => (theme === 'system' ? (media().matches ? 'dark' : 'light') : theme)

/**
 * Light, dark or system theme. The choice is saved in localStorage and applied as the `dark` class on <html>;
 * index.html applies it before React loads, so there is no flash of the wrong theme.
 */
export const ThemeProvider = ({ children }) => {
  const [theme, setThemeState] = useState(() => localStorage.getItem(STORAGE_KEY) ?? 'system')
  const [resolved, setResolved] = useState(() => resolve(theme))

  useEffect(() => {
    const apply = () => {
      const next = resolve(theme)
      setResolved(next)
      document.documentElement.classList.toggle('dark', next === 'dark')
    }
    apply()
    if (theme !== 'system') return undefined
    const query = media()
    query.addEventListener('change', apply)
    return () => query.removeEventListener('change', apply)
  }, [theme])

  const setTheme = useCallback((next) => {
    localStorage.setItem(STORAGE_KEY, next)
    setThemeState(next)
  }, [])

  const value = useMemo(() => ({ theme, resolved, setTheme }), [theme, resolved, setTheme])
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}
