import { useCallback, useEffect, useMemo, useState } from 'react'
import { setSessionExpiredHandler } from '../api/client'
import { authApi, userApi } from '../api/endpoints'
import { tokenStorage } from '../api/tokenStorage'
import { AuthContext } from './useAuth'

/**
 * Shares the logged-in user with every component.
 * Only the tokens are persisted; the profile is always reloaded from GET /users/me,
 * so it can never go stale or disagree with the server.
 */
export const AuthContextProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  // true while we check a token saved by an earlier visit
  const [loading, setLoading] = useState(() => Boolean(tokenStorage.getRefreshToken()))

  const loadUser = useCallback(async () => {
    const me = await userApi.me()
    setUser(me)
    return me
  }, [])

  useEffect(() => {
    setSessionExpiredHandler(() => setUser(null))
    if (!tokenStorage.getRefreshToken()) return
    userApi
      .me()
      .then(setUser)
      .catch(() => {
        tokenStorage.clear()
        setUser(null)
      })
      .finally(() => setLoading(false))
  }, [])

  const login = useCallback(
    async (credentials) => {
      tokenStorage.save(await authApi.login(credentials))
      return loadUser()
    },
    [loadUser],
  )

  /** Registration also returns tokens, so the new user is logged in right away. */
  const register = useCallback(
    async (body) => {
      tokenStorage.save(await authApi.register(body))
      return loadUser()
    },
    [loadUser],
  )

  const logout = useCallback(async () => {
    const refreshToken = tokenStorage.getRefreshToken()
    tokenStorage.clear()
    setUser(null)
    if (refreshToken) {
      // Revokes the refresh token on the server; the user is logged out locally either way.
      await authApi.logout(refreshToken).catch(() => {})
    }
  }, [])

  const value = useMemo(
    () => ({ user, loading, login, register, logout, reloadUser: loadUser }),
    [user, loading, login, register, logout, loadUser],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
