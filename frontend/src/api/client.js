import axios from 'axios'
import { tokenStorage } from './tokenStorage'

export const API_URL = (import.meta.env.VITE_API_URL ?? 'http://localhost:8080').replace(/\/$/, '')

/** Axios instance for the backend's /api/v1 routes. */
export const api = axios.create({ baseURL: `${API_URL}/api/v1` })

// A bare instance for /auth/refresh, so a failing refresh never triggers another refresh.
const refreshClient = axios.create({ baseURL: `${API_URL}/api/v1` })

let onSessionExpired = () => {}
/** Lets AuthContext log the user out when the refresh token is no longer valid. */
export const setSessionExpiredHandler = (handler) => {
  onSessionExpired = handler
}

api.interceptors.request.use((config) => {
  const token = tokenStorage.getAccessToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Several requests can fail with 401 at the same time; they all wait for one refresh,
// because the backend rotates the refresh token and a second use of the old one would fail.
let refreshPromise = null

const refreshTokens = () => {
  if (!refreshPromise) {
    const refreshToken = tokenStorage.getRefreshToken()
    refreshPromise = (refreshToken
      ? refreshClient.post('/auth/refresh', { refreshToken }).then(({ data }) => {
          tokenStorage.save(data)
          return data.accessToken
        })
      : Promise.reject(new Error('No refresh token'))
    ).finally(() => {
      refreshPromise = null
    })
  }
  return refreshPromise
}

/** Gets a new access token with the refresh token (shared with the 401 retry); for the WebSocket's CONNECT. */
export const refreshAccessToken = () => refreshTokens()

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config
    const isAuthCall = original?.url?.startsWith('/auth/')
    if (error.response?.status !== 401 || !original || original._retried || isAuthCall) {
      throw error
    }
    original._retried = true
    try {
      const accessToken = await refreshTokens()
      original.headers.Authorization = `Bearer ${accessToken}`
      return api(original)
    } catch {
      tokenStorage.clear()
      onSessionExpired()
      throw error
    }
  },
)

/**
 * Turns an API error into a message for the user. The backend answers with RFC 9457
 * problem+json: { title, detail, errors: { field: message } }.
 */
export const errorMessage = (error, fallback = 'Đã có lỗi xảy ra, vui lòng thử lại') => {
  const problem = error?.response?.data
  if (problem?.errors) {
    return Object.entries(problem.errors)
      .map(([field, message]) => `${field}: ${message}`)
      .join('\n')
  }
  // The server's 401 text is English; on the login form it can only mean wrong credentials.
  if (error?.response?.status === 401) return 'Email hoặc mật khẩu không đúng'
  if (problem?.detail) return problem.detail
  if (!error?.response) return 'Không kết nối được tới máy chủ'
  return fallback
}
