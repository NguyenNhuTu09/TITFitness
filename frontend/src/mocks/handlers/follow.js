import { HttpResponse } from 'msw'
import { canView, db, follow, followers, following, isBlocked, unfollow, userCard } from '../db'
import { simulateAfterFollow } from '../realtime'
import { cursorPage, loadUser, matches, problem, route } from '../utils'

const followResult = (user, state) =>
  HttpResponse.json({ followState: state, followerCount: followers(user.id).length })

/** GET /users/{id}/followers or /following: user cards, newest follow first, filtered by ?q. */
const listHandler = (path, pick, otherSide) =>
  route('get', path, async ({ request, params, url, viewerId }) => {
    const user = await loadUser(request, params.id)
    if (!user || isBlocked(user.id, viewerId)) return problem(404, 'Không tìm thấy người dùng')
    if (!canView(viewerId, user).followLists) return problem(403, 'Danh sách này đang ẩn')
    const q = url.searchParams.get('q')?.trim()
    const cards = pick(user.id)
      .map((f) => db.users.get(f[otherSide]))
      .filter(Boolean)
      .filter((u) => !isBlocked(viewerId, u.id) && !isBlocked(u.id, viewerId))
      .filter((u) => !q || matches(u.userName, q) || matches(u.lastFirstName, q))
      .map((u) => userCard(viewerId, u))
    return cursorPage(cards, url)
  })

export const followHandlers = [
  route('put', '/users/:id/follow', async ({ request, params, viewerId }) => {
    if (params.id === viewerId) return problem(400, 'Bạn không thể tự theo dõi mình')
    const user = await loadUser(request, params.id)
    if (!user || isBlocked(user.id, viewerId)) return problem(404, 'Không tìm thấy người dùng')
    if (isBlocked(viewerId, user.id)) return problem(400, 'Bỏ chặn người này trước khi theo dõi')
    const state = follow(viewerId, user.id)
    simulateAfterFollow(viewerId, user.id, state)
    return followResult(user, state)
  }),

  route('delete', '/users/:id/follow', async ({ request, params, viewerId }) => {
    const user = await loadUser(request, params.id)
    if (!user) return problem(404, 'Không tìm thấy người dùng')
    unfollow(viewerId, user.id)
    return followResult(user, 'NONE')
  }),

  route('delete', '/users/me/followers/:id', ({ params, viewerId }) => {
    unfollow(params.id, viewerId)
    return new HttpResponse(null, { status: 204 })
  }),

  listHandler('/users/:id/followers', followers, 'follower'),
  listHandler('/users/:id/following', following, 'followee'),
]
