import { HttpResponse } from 'msw'
import { follow, pendingRequests } from '../db'
import { problem, route } from '../utils'

const VISIBILITY = ['PUBLIC', 'FOLLOWERS', 'PRIVATE']

const valid = (body) =>
  body && typeof body.privateAccount === 'boolean' && typeof body.showFollowLists === 'boolean'
  && typeof body.showBody === 'boolean'
  && ['food', 'exercise', 'plan'].every((kind) => VISIBILITY.includes(body.defaultVisibility?.[kind]))

export const privacyHandlers = [
  route('get', '/users/me/privacy', ({ viewer }) => HttpResponse.json(viewer.privacy)),

  route('put', '/users/me/privacy', async ({ request, viewer }) => {
    const body = await request.json().catch(() => null)
    if (!valid(body)) return problem(400, 'Cài đặt không hợp lệ')
    const turnsPrivate = body.privateAccount && !viewer.privacy.privateAccount
    viewer.privacy = {
      privateAccount: body.privateAccount,
      defaultVisibility: { food: body.defaultVisibility.food, exercise: body.defaultVisibility.exercise, plan: body.defaultVisibility.plan },
      showFollowLists: body.showFollowLists,
      showBody: body.showBody,
    }
    // So "Yêu cầu theo dõi" has something to accept: two mock people ask as soon as the account turns private.
    if (turnsPrivate && pendingRequests(viewer.id).length === 0) ['mock-user-10', 'mock-user-11'].forEach((id) => follow(id, viewer.id))
    return HttpResponse.json(viewer.privacy)
  }),
]
