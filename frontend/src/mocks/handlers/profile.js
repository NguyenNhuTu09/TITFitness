import { bypass, HttpResponse, passthrough } from 'msw'
import { contentCounts, isBlocked, isMockUser, profile } from '../db'
import { apiUrl, loadUser, problem, route } from '../utils'

const IS_TEST = import.meta.env.MODE === 'test'

/** Real totals of a real account's foods and exercises (the library already serves them). */
const realContent = async (request, user, viewerId) => {
  if (isMockUser(user.id)) return contentCounts(viewerId, user.id)
  if (IS_TEST) return user.content
  const headers = new Headers({ Authorization: request.headers.get('Authorization') ?? '' })
  const total = (path) => fetch(bypass(new Request(apiUrl(`${path}?author=${user.id}&size=1`), { headers })))
    .then((response) => (response.ok ? response.json() : null))
    .then((page) => page?.totalItems ?? 0)
    .catch(() => 0)
  const plans = user.id === viewerId
    ? fetch(bypass(new Request(apiUrl('/plans'), { headers }))).then((r) => (r.ok ? r.json() : [])).then((list) => list.length).catch(() => 0)
    : 0
  const [foods, exercises, planCount] = await Promise.all([total('/foods'), total('/exercises'), plans])
  return { ...user.content, foods, exercises, plans: planCount }
}

export const profileHandlers = [
  route('get', '/users/:id/profile', async ({ request, params, viewerId }) => {
    const user = await loadUser(request, params.id)
    if (!user || isBlocked(user.id, viewerId)) return problem(404, 'Không tìm thấy người dùng')
    return HttpResponse.json(profile(viewerId, user, await realContent(request, user, viewerId)))
  }),

  // Phase 1 adds `bio` to the existing PATCH /users/me. The mock keeps the bio and lets the rest reach the backend.
  route('patch', '/users/me', async ({ request, viewer }) => {
    const body = await request.clone().json().catch(() => ({}))
    if ('bio' in body) {
      const bio = body.bio?.trim() || null
      if (bio && bio.length > 160) return problem(400, 'Tiểu sử tối đa 160 ký tự')
      viewer.bio = bio
    }
    if (IS_TEST) return HttpResponse.json({ id: viewer.id, userName: viewer.userName, bio: viewer.bio })
    const rest = Object.fromEntries(Object.entries(body).filter(([key]) => key !== 'bio'))
    if (Object.keys(rest).length === 0) {
      const me = await fetch(bypass(new Request(apiUrl('/users/me'), { headers: request.headers }))).then((r) => r.json())
      return HttpResponse.json({ ...me, bio: viewer.bio })
    }
    const response = await fetch(bypass(new Request(request.url, {
      method: 'PATCH', headers: request.headers, body: JSON.stringify(rest),
    })))
    if (!response.ok) return response
    return HttpResponse.json({ ...(await response.json()), bio: viewer.bio })
  }),

  // GET /users/me gains `bio` too.
  route('get', '/users/me', async ({ request, viewer }) => {
    if (IS_TEST) return passthrough()
    const response = await fetch(bypass(request))
    if (!response.ok) return response
    return HttpResponse.json({ ...(await response.json()), bio: viewer.bio })
  }),
]
