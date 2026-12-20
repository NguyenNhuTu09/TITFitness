import { bypass, delay, http, HttpResponse } from 'msw'
import { API_URL } from '../api/client'
import { ensureUser, isMockUser } from './db'

/** Viewer used when a request carries no token (component tests). Same id as the test user in src/test/render.jsx. */
export const TEST_VIEWER = 'u1'

const IS_TEST = import.meta.env.MODE === 'test'

export const apiUrl = (path) => `${API_URL}/api/v1${path}`

export const problem = (status, detail) =>
  HttpResponse.json({ type: 'about:blank', title: detail, status, detail }, { status, headers: { 'Content-Type': 'application/problem+json' } })

/** The user id (JWT subject) of the request, without checking the signature: the real backend does that. */
export const viewerIdOf = (request) => {
  const token = request.headers.get('Authorization')?.replace(/^Bearer\s+/i, '')
  if (!token) return TEST_VIEWER
  try {
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')))
    return payload.sub ?? TEST_VIEWER
  } catch {
    return TEST_VIEWER
  }
}

const realInfo = new Map()

/** Name and avatar of a real account from the real backend (GET /users/{id}), once per id. Null if it can't be read. */
export const fetchRealUser = (request, id) => {
  if (IS_TEST || isMockUser(id)) return Promise.resolve(null)
  if (!realInfo.has(id)) {
    const headers = new Headers()
    const auth = request.headers.get('Authorization')
    if (auth) headers.set('Authorization', auth)
    realInfo.set(id, fetch(bypass(new Request(apiUrl(`/users/${id}`), { headers })))
      .then((response) => (response.ok ? response.json() : null))
      .catch(() => null))
  }
  return realInfo.get(id)
}

/** Adds a real account to the mock data (with its real name when the backend knows it). Null if it does not exist. */
export const loadUser = async (request, id) => {
  if (isMockUser(id)) return ensureUser(id)
  const info = await fetchRealUser(request, id)
  if (!info && !IS_TEST) return null
  return ensureUser(id, info ?? {})
}

/**
 * Wraps a resolver with what every mock does: a fake delay of 200–600 ms (none in tests), `?__fail=1` to see the
 * error state, and the viewer's id and record ({ viewer, viewerId } next to MSW's request and params).
 */
export const route = (method, path, resolver) =>
  http[method](apiUrl(path), async (info) => {
    if (!IS_TEST) await delay(200 + Math.round(Math.random() * 400))
    const url = new URL(info.request.url)
    if (url.searchParams.get('__fail') === '1') return problem(500, 'Lỗi giả lập (__fail=1)')
    const viewerId = viewerIdOf(info.request)
    const viewer = await loadUser(info.request, viewerId)
    return resolver({ ...info, url, viewerId, viewer })
  })

const encodeCursor = (offset) => btoa(`o:${offset}`)
const decodeCursor = (cursor) => {
  if (!cursor) return 0
  try {
    const [tag, value] = atob(cursor).split(':')
    const offset = Number(value)
    return tag === 'o' && Number.isInteger(offset) && offset >= 0 ? offset : null
  } catch {
    return null
  }
}

/** One CursorPage of `items` for ?cursor and ?size (default 20, max 50); a Response with 400 if they are invalid. */
export const cursorPage = (items, url) => {
  const size = Number(url.searchParams.get('size') ?? 20)
  const offset = decodeCursor(url.searchParams.get('cursor'))
  if (offset === null || !Number.isInteger(size) || size < 1 || size > 50) return problem(400, 'Tham số phân trang không hợp lệ')
  const slice = items.slice(offset, offset + size)
  const hasNext = offset + size < items.length
  return HttpResponse.json({ items: slice, nextCursor: hasNext ? encodeCursor(offset + size) : null, hasNext })
}

/** Case- and accent-insensitive match for ?q. */
export const matches = (text, q) => {
  const fold = (s) => (s ?? '').normalize('NFD').replace(/\p{Diacritic}/gu, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase()
  return fold(text).includes(fold(q))
}

export const isTestMode = IS_TEST

/**
 * Sends the request on to the real backend (optionally to `url`, with another JSON `body`) and returns the parsed
 * JSON as { ok, status, data, response }. In tests there is no backend: returns null.
 */
export const forward = async (request, { url = request.url, method = request.method, body } = {}) => {
  if (IS_TEST) return null
  const headers = new Headers(request.headers)
  headers.delete('content-length')
  const init = { method, headers }
  if (body !== undefined) {
    init.body = JSON.stringify(body)
    headers.set('Content-Type', 'application/json')
  } else if (!['GET', 'HEAD'].includes(method)) {
    init.body = await request.clone().text()
  }
  const response = await fetch(bypass(new Request(url, init)))
  const text = await response.text()
  let data = null
  try { data = text ? JSON.parse(text) : null } catch { data = text }
  return { ok: response.ok, status: response.status, data, response: () => new Response(text, { status: response.status, headers: response.headers }) }
}

/** One PageResponse of `items` for ?page and ?size. */
export const pageOf = (items, url, defaultSize = 20) => {
  const page = Math.max(0, Number(url.searchParams.get('page') ?? 0))
  const size = Math.min(100, Math.max(1, Number(url.searchParams.get('size') ?? defaultSize)))
  const totalItems = items.length
  const totalPages = Math.ceil(totalItems / size)
  return { items: items.slice(page * size, page * size + size), page, size, totalItems, totalPages, hasNext: page + 1 < totalPages }
}
