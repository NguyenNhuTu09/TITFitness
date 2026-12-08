// Tokens live in localStorage so a page reload keeps the session.
// The access token is short-lived (15 min); the refresh token is rotated on every refresh.
const ACCESS_KEY = 'titfitness.accessToken'
const REFRESH_KEY = 'titfitness.refreshToken'

export const tokenStorage = {
  getAccessToken: () => localStorage.getItem(ACCESS_KEY),
  getRefreshToken: () => localStorage.getItem(REFRESH_KEY),
  save({ accessToken, refreshToken }) {
    localStorage.setItem(ACCESS_KEY, accessToken)
    localStorage.setItem(REFRESH_KEY, refreshToken)
  },
  clear() {
    localStorage.removeItem(ACCESS_KEY)
    localStorage.removeItem(REFRESH_KEY)
  },
}
