import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll } from 'vitest'
import { api } from '../api/client'
import { db, publicUser, resetDb } from '../mocks/db'
import { allHandlers } from '../mocks/handlers'
import { apiUrl } from '../mocks/utils'

const emptyPage = { items: [], page: 0, size: 12, totalItems: 0, totalPages: 0, hasNext: false }

/** Existing endpoints the social screens also call, answered from the mock data so tests need no backend. */
const existing = [
  http.get(apiUrl('/users/:id'), ({ params }) => {
    const user = db.users.get(params.id)
    return user ? HttpResponse.json(publicUser(user)) : HttpResponse.json({ status: 404, detail: 'Không tìm thấy' }, { status: 404 })
  }),
  http.get(apiUrl('/foods'), () => HttpResponse.json(emptyPage)),
  http.get(apiUrl('/exercises'), () => HttpResponse.json(emptyPage)),
]

export const server = setupServer(...allHandlers, ...existing)

/** Starts the mock API for the tests of one file, with fresh data for every test. */
export const useMockServer = () => {
  let adapter
  beforeAll(() => {
    adapter = api.defaults.adapter
    // jsdom's XMLHttpRequest applies CORS (the test page and the API are on different ports); fetch in Node does not.
    api.defaults.adapter = 'fetch'
    server.listen({ onUnhandledRequest: 'error' })
  })
  afterEach(() => {
    server.resetHandlers()
    resetDb()
  })
  afterAll(() => {
    server.close()
    api.defaults.adapter = adapter
  })
}
