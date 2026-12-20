import { HttpResponse } from 'msw'
import { canSeeItem, catalogResponse, db, followState, followers, isBlocked, publicUser, planResponse, userCard } from '../db'
import { cursorPage, pageOf, problem, route } from '../utils'

const TYPES = ['FOOD', 'EXERCISE', 'PLAN']

/**
 * Phase 3: the feed (new foods, exercises and plans of people I follow), Khám phá plans and who to follow.
 * Built from db.content on every request ("fan-out on read", like the backend plan).
 */
export const feedHandlers = [
  route('get', '/feed', ({ url, viewerId }) => {
    const type = url.searchParams.get('type')
    if (type && !TYPES.includes(type)) return problem(400, 'type không hợp lệ')
    const followed = new Set(db.follows.filter((f) => f.follower === viewerId && f.status === 'ACTIVE').map((f) => f.followee))
    const author = (id) => publicUser(db.users.get(id))
    const items = [
      ...db.content.foods.map((food) => ({ type: 'FOOD', ownerId: food.author.id, createdAt: food.createdAt, visibility: food.visibility,
        build: () => ({ food: catalogResponse(viewerId, food) }), key: food.id })),
      ...db.content.exercises.map((exercise) => ({ type: 'EXERCISE', ownerId: exercise.author.id, createdAt: exercise.createdAt,
        visibility: exercise.visibility, build: () => ({ exercise: catalogResponse(viewerId, exercise) }), key: exercise.id })),
      ...db.content.plans.map((plan) => ({ type: 'PLAN', ownerId: plan.userId,
        createdAt: plan.createdAt, visibility: plan.visibility, build: () => ({ plan: planResponse(viewerId, plan) }), key: plan.id })),
    ]
      .filter((a) => followed.has(a.ownerId) && (!type || a.type === type) && canSeeItem(viewerId, a.ownerId, a.visibility))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((a) => ({ id: `act-${a.key}`, type: a.type, createdAt: a.createdAt, author: author(a.ownerId), ...a.build() }))
    return cursorPage(items, url)
  }),

  route('get', '/explore/plans', ({ url, viewerId }) => {
    const sort = url.searchParams.get('sort') ?? 'POPULAR'
    if (!['POPULAR', 'NEWEST'].includes(sort)) return problem(400, 'sort không hợp lệ')
    const plans = db.content.plans
      .filter((plan) => plan.visibility === 'PUBLIC' && canSeeItem(viewerId, plan.userId, 'PUBLIC'))
      .sort(sort === 'POPULAR'
        ? (a, b) => b.copyCount - a.copyCount || b.createdAt.localeCompare(a.createdAt)
        : (a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((plan) => planResponse(viewerId, plan))
    return HttpResponse.json(pageOf(plans, url))
  }),

  route('get', '/users/suggestions', ({ url, viewerId, viewer }) => {
    const size = Number(url.searchParams.get('size') ?? 5)
    if (!Number.isInteger(size) || size < 1 || size > 20) return problem(400, 'size phải từ 1 đến 20')
    const goal = viewer.body?.goal
    const cards = [...db.users.values()]
      .filter((u) => u.id !== viewerId && followState(viewerId, u.id) === 'NONE' && !isBlocked(viewerId, u.id) && !isBlocked(u.id, viewerId))
      .sort((a, b) => Number(b.body?.goal === goal) - Number(a.body?.goal === goal) || followers(b.id).length - followers(a.id).length)
      .slice(0, size)
      .map((u) => userCard(viewerId, u))
    return HttpResponse.json(cards)
  }),
]
