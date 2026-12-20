import { HttpResponse } from 'msw'
import { canSeeItem, catalogResponse, db } from '../db'
import { forward, isTestMode, matches, pageOf, problem, route } from '../utils'

/**
 * Phase 2 for the existing GET/POST/PUT /foods and /exercises: items gain `visibility`, the library leaves out what
 * the viewer may not see, and `author={mock id}` lists that mock person's items (FOLLOWERS ones only for followers).
 * Real items keep coming from the backend; the visibility the viewer picks for them is remembered here.
 */
const catalog = (kind) => {
  const base = kind === 'food' ? '/foods' : '/exercises'
  const list = () => (kind === 'food' ? db.content.foods : db.content.exercises)
  const nameOf = (item) => (kind === 'food' ? item.nameFood : item.nameExer)
  const isMock = (id) => id?.startsWith(`mock-${kind}-`)
  const decorate = (item) => ({ ...item, visibility: db.content.overrides.get(item.id) ?? item.visibility ?? 'PUBLIC' })
  // FOLLOWERS items appear only with author= (on the profile), never in the library.
  const visibleReal = (viewerId, author) => (item) =>
    item.visibility === 'PUBLIC' || item.author?.id === viewerId
    || (Boolean(author) && canSeeItem(viewerId, item.author?.id, item.visibility))

  const mockPage = (viewerId, url) => {
    const author = url.searchParams.get('author')
    const q = url.searchParams.get('q')
    const liked = url.searchParams.get('liked') === 'true'
    const saved = url.searchParams.get('saved') === 'true'
    const items = list()
      .filter((item) => (author ? item.author.id === author : item.visibility === 'PUBLIC'))
      .filter((item) => canSeeItem(viewerId, item.author.id, item.visibility))
      .filter((item) => !q || matches(nameOf(item), q))
      .filter((item) => (!liked || item.likedBy.has(viewerId)) && (!saved || item.savedBy.has(viewerId)))
      .map((item) => catalogResponse(viewerId, item))
    return pageOf(items, url, 12)
  }

  const reaction = (field, on) => route(on ? 'put' : 'delete', `${base}/:id/${field}`, async ({ request, params, viewerId }) => {
    if (!isMock(params.id)) {
      const real = await forward(request)
      return real ? real.response() : problem(404, 'Không tìm thấy')
    }
    const item = list().find((i) => i.id === params.id)
    if (!item) return problem(404, 'Không tìm thấy')
    const set = field === 'like' ? item.likedBy : item.savedBy
    const had = set.has(viewerId)
    if (on && !had) { set.add(viewerId); item[`${field}Count`] += 1 }
    if (!on && had) { set.delete(viewerId); item[`${field}Count`] -= 1 }
    return HttpResponse.json({ likeCount: item.likeCount, saveCount: item.saveCount, liked: item.likedBy.has(viewerId), saved: item.savedBy.has(viewerId) })
  })

  const save = (method, path) => route(method, path, async ({ request, viewer }) => {
    const body = await request.clone().json().catch(() => ({}))
    const { visibility, ...rest } = body
    const real = await forward(request, { body: rest })
    if (!real) return problem(501, 'Không có backend trong test')
    if (!real.ok) return real.response()
    const chosen = visibility ?? (method === 'post' ? viewer.privacy.defaultVisibility[kind] : undefined)
    if (chosen) db.content.overrides.set(real.data.id, chosen)
    return HttpResponse.json(decorate(real.data), { status: real.status })
  })

  return [
    route('get', base, async ({ request, url, viewerId }) => {
      const author = url.searchParams.get('author')
      if (author?.startsWith('mock-user-') || isTestMode) return HttpResponse.json(mockPage(viewerId, url))
      const real = await forward(request)
      if (!real.ok) return real.response()
      const items = real.data.items.map(decorate)
      const visible = items.filter(visibleReal(viewerId, author))
      // Items hidden here still count in totalItems; the real backend filters before paging.
      return HttpResponse.json({ ...real.data, items: visible })
    }),
    route('get', `${base}/:id`, async ({ request, params, viewerId }) => {
      if (params.id === 'facets') {
        const real = await forward(request)
        return real ? real.response() : problem(404, 'Không tìm thấy')
      }
      if (isMock(params.id)) {
        const item = list().find((i) => i.id === params.id)
        if (!item || !canSeeItem(viewerId, item.author.id, item.visibility)) return problem(404, 'Không tìm thấy')
        return HttpResponse.json(catalogResponse(viewerId, item))
      }
      const real = await forward(request)
      if (!real) return problem(404, 'Không tìm thấy')
      return real.ok ? HttpResponse.json(decorate(real.data)) : real.response()
    }),
    save('post', base),
    save('put', `${base}/:id`),
    reaction('like', true), reaction('like', false), reaction('save', true), reaction('save', false),
  ]
}

export const contentHandlers = [...catalog('food'), ...catalog('exercise')]
