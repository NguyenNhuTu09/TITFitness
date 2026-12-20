import { HttpResponse } from 'msw'
import { addIsoDays } from '../content'
import { canSeeItem, db, isMockUser, planDaysResponse, planResponse, publicUser } from '../db'
import { forward, loadUser, pageOf, problem, route } from '../utils'

/**
 * Phase 2 plans: GET /users/{id}/plans, other people's plans read only, `visibility` on PATCH, and
 * "Dùng kế hoạch này" (duplicate someone else's plan). Mock plans (mock-plan-N) live in db.content; real plans
 * still come from the backend and get the new fields (visibility remembered here, owner, mine, copyCount).
 */
const isMockPlan = (id) => id?.startsWith('mock-plan-')
const findPlan = (id) => db.content.plans.find((p) => p.id === id)

const decorateReal = (viewer, plan) => ({
  ...plan,
  visibility: db.content.overrides.get(plan.id) ?? viewer.privacy.defaultVisibility.plan,
  owner: publicUser(viewer),
  mine: true,
  copyCount: 0,
  copiedFrom: db.content.copies.get(plan.id) ?? null,
})

const visiblePlan = (viewerId, id) => {
  const plan = findPlan(id)
  return plan && canSeeItem(viewerId, plan.userId, plan.visibility) ? plan : null
}

const byNewest = (a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? '')

export const planHandlers = [
  route('get', '/users/:id/plans', async ({ request, params, url, viewerId, viewer }) => {
    const user = await loadUser(request, params.id)
    if (!user) return problem(404, 'Không tìm thấy người dùng')
    const mock = db.content.plans
      .filter((p) => p.userId === user.id && canSeeItem(viewerId, user.id, p.visibility))
      .map((p) => planResponse(viewerId, p))
    let real = []
    if (user.id === viewerId && !isMockUser(user.id)) {
      const mine = await forward(request, { url: request.url.replace(/\/users\/[^/]+\/plans.*$/, '/plans') })
      real = mine?.ok ? mine.data.map((p) => decorateReal(viewer, p)) : []
    }
    return HttpResponse.json(pageOf([...mock, ...real].sort(byNewest), url))
  }),

  // My plans list (existing): real plans with the new fields, plus copies of mock plans made in this session.
  route('get', '/plans', async ({ request, viewerId, viewer }) => {
    const copies = db.content.plans.filter((p) => p.userId === viewerId).map((p) => planResponse(viewerId, p))
    const real = await forward(request)
    if (real && !real.ok) return real.response()
    return HttpResponse.json([...copies, ...(real?.data ?? []).map((p) => decorateReal(viewer, p))].sort(byNewest))
  }),

  route('get', '/plans/:id', async ({ request, params, viewerId, viewer }) => {
    if (isMockPlan(params.id)) {
      const plan = visiblePlan(viewerId, params.id)
      return plan ? HttpResponse.json(planResponse(viewerId, plan)) : problem(404, 'Không tìm thấy kế hoạch')
    }
    const real = await forward(request)
    if (!real) return problem(404, 'Không tìm thấy kế hoạch')
    return real.ok ? HttpResponse.json(decorateReal(viewer, real.data)) : real.response()
  }),

  route('get', '/plans/:id/days', async ({ request, params, viewerId }) => {
    if (isMockPlan(params.id)) {
      const plan = visiblePlan(viewerId, params.id)
      return plan ? HttpResponse.json(planDaysResponse(viewerId, plan)) : problem(404, 'Không tìm thấy kế hoạch')
    }
    const real = await forward(request)
    return real ? real.response() : problem(404, 'Không tìm thấy kế hoạch')
  }),

  route('patch', '/plans/:id', async ({ request, params, viewerId, viewer }) => {
    const { visibility, ...rest } = await request.clone().json().catch(() => ({}))
    if (isMockPlan(params.id)) {
      const plan = findPlan(params.id)
      if (!plan || plan.userId !== viewerId) return problem(404, 'Không tìm thấy kế hoạch')
      Object.assign(plan, Object.fromEntries(Object.entries({ ...rest, visibility }).filter(([, v]) => v !== undefined)))
      return HttpResponse.json(planResponse(viewerId, plan))
    }
    const real = Object.keys(rest).length
      ? await forward(request, { body: rest })
      : await forward(request, { method: 'GET' })
    if (!real) return problem(404, 'Không tìm thấy kế hoạch')
    if (!real.ok) return real.response()
    if (visibility) db.content.overrides.set(real.data.id, visibility)
    return HttpResponse.json(decorateReal(viewer, real.data))
  }),

  route('post', '/plans/:id/duplicate', async ({ request, params, viewerId, viewer }) => {
    const body = await request.clone().json().catch(() => ({}))
    if (!body.dayStart) return problem(400, 'dayStart: không được để trống')
    if (!isMockPlan(params.id)) {
      const real = await forward(request)
      if (!real) return problem(404, 'Không tìm thấy kế hoạch')
      return real.ok ? HttpResponse.json(decorateReal(viewer, real.data), { status: 201 }) : real.response()
    }
    const source = visiblePlan(viewerId, params.id)
    if (!source) return problem(404, 'Không tìm thấy kế hoạch')
    const sourceDays = db.content.days.get(source.id) ?? []
    const copy = {
      id: `mock-plan-${db.content.plans.length + 1}`, userId: viewerId, planName: body.planName?.trim() || source.planName,
      descPlan: source.descPlan, dayStart: body.dayStart, dayEnd: addIsoDays(body.dayStart, sourceDays.length - 1),
      status: 'IN_PROGRESS', createdAt: new Date().toISOString(), visibility: 'PRIVATE', copyCount: 0,
      copiedFrom: source.userId === viewerId ? null : { planId: source.id, owner: publicUser(db.users.get(source.userId)) },
    }
    db.content.plans.push(copy)
    db.content.days.set(copy.id, sourceDays.map((day, d) => ({
      ...day, id: `${copy.id}-d${d + 1}`, planId: copy.id, date: addIsoDays(body.dayStart, d), note: null,
      items: day.items.map((item, i) => ({ ...item, id: `${copy.id}-d${d + 1}-i${i + 1}`, done: false, doneAt: null, skipped: false })),
    })))
    if (source.userId !== viewerId) source.copyCount += 1
    return HttpResponse.json(planResponse(viewerId, copy), { status: 201 })
  }),
]

