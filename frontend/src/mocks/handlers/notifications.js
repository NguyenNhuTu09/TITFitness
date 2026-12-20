import { HttpResponse } from 'msw'
import {
  acceptRequest, block, blocksOf, db, isBlocked, notificationResponse, notificationsOf, pendingRequests, unblock, unreadCount, userCard,
} from '../db'
import { cursorPage, loadUser, problem, route } from '../utils'

/** Phase 4: notifications (REST side), follow requests to a private account, and blocks. */
export const notificationHandlers = [
  route('get', '/notifications', ({ url, viewerId }) => cursorPage(notificationsOf(viewerId).map(notificationResponse), url)),

  route('get', '/notifications/unread-count', ({ viewerId }) => HttpResponse.json({ count: unreadCount(viewerId) })),

  route('post', '/notifications/read', async ({ request, viewerId }) => {
    const body = await request.json().catch(() => ({}))
    const ids = body?.ids?.length ? new Set(body.ids) : null
    if (ids && ids.size > 100) return problem(400, 'Tối đa 100 id')
    db.notifications.forEach((n) => {
      if (n.recipient === viewerId && (!ids || ids.has(n.id))) n.read = true
    })
    return new HttpResponse(null, { status: 204 })
  }),

  route('get', '/users/me/follow-requests', ({ url, viewerId }) =>
    cursorPage(pendingRequests(viewerId).map((f) => db.users.get(f.follower)).filter(Boolean).map((u) => userCard(viewerId, u)), url)),

  route('put', '/users/me/follow-requests/:id', ({ params, viewerId }) =>
    (acceptRequest(viewerId, params.id) ? new HttpResponse(null, { status: 204 }) : problem(404, 'Không có yêu cầu này'))),

  route('delete', '/users/me/follow-requests/:id', ({ params, viewerId }) => {
    const index = db.follows.findIndex((f) => f.follower === params.id && f.followee === viewerId && f.status === 'PENDING')
    if (index !== -1) db.follows.splice(index, 1)
    return new HttpResponse(null, { status: 204 })
  }),

  route('put', '/users/:id/block', async ({ request, params, viewerId }) => {
    if (params.id === viewerId) return problem(400, 'Bạn không thể tự chặn mình')
    const user = await loadUser(request, params.id)
    if (!user || isBlocked(user.id, viewerId)) return problem(404, 'Không tìm thấy người dùng')
    block(viewerId, user.id)
    return new HttpResponse(null, { status: 204 })
  }),

  route('delete', '/users/:id/block', ({ params, viewerId }) => {
    unblock(viewerId, params.id)
    return new HttpResponse(null, { status: 204 })
  }),

  route('get', '/users/me/blocks', ({ url, viewerId }) =>
    cursorPage(blocksOf(viewerId).map((b) => db.users.get(b.blocked)).filter(Boolean).map((u) => userCard(viewerId, u)), url)),
]
