import { api } from './client'
import { tokenStorage } from './tokenStorage'

const data = (request) => request.then((response) => response.data)

/**
 * Loads every page of a paged list endpoint and returns the items.
 * For the current screens, which still filter on the client; new screens should request one page at a time.
 */
const allPages = async (path, params = {}) => {
  const items = []
  for (let page = 0; ; page += 1) {
    const result = await data(api.get(path, { params: { ...params, page, size: 100 } }))
    items.push(...result.items)
    if (!result.hasNext) return items
  }
}

export const authApi = {
  login: (credentials) => data(api.post('/auth/login', credentials)),
  register: (body) => data(api.post('/auth/register', body)),
  logout: (refreshToken) => api.post('/auth/logout', { refreshToken }),
}

export const userApi = {
  me: () => data(api.get('/users/me')),
  findById: (id) => data(api.get(`/users/${id}`)),
  /** Partial update: only the fields sent change. */
  updateMe: (changes) => data(api.patch('/users/me', changes)),
  /** Ends every other session and keeps this one logged in with the new token pair. */
  changePassword: async (currentPassword, newPassword) => {
    tokenStorage.save(await data(api.put('/users/me/password', { currentPassword, newPassword })))
  },
  body: () => data(api.get('/users/me/body')),
  /** { heightCm, weightKg, activityLevel, goal, dailyCalorieTarget } */
  updateBody: (body) => data(api.put('/users/me/body', body)),
  /** { bmr, tdee, suggestedTarget, target, goal, missing } */
  energy: () => data(api.get('/users/me/energy')),
  bodyLogs: (from, to) => data(api.get('/users/me/body-logs', { params: { from, to } })),
  logWeight: (entry) => data(api.post('/users/me/body-logs', entry)),
  deleteBodyLog: (id) => api.delete(`/users/me/body-logs/${id}`),
}

export const foodApi = {
  /** One page: { items, page, size, totalItems, totalPages, hasNext }. Params: q, type, country, minCalo, maxCalo, author, liked, saved, sort, page, size. */
  find: (params) => data(api.get('/foods', { params })),
  findAll: () => allPages('/foods'),
  /** Counts for the filter chips: { total, types, countries, calories }. Same params as find, without paging. */
  facets: (params) => data(api.get('/foods/facets', { params })),
  /** Whole-word search in name, ingredients and description; accents optional ("pho" finds "Phở"). */
  search: (q) => data(api.get('/foods', { params: { q, size: 10 } })).then((page) => page.items),
  findById: (id) => data(api.get(`/foods/${id}`)),
  create: (body) => data(api.post('/foods', body)),
  update: (id, body) => data(api.put(`/foods/${id}`, body)),
  remove: (id) => api.delete(`/foods/${id}`),
  like: (id) => data(api.put(`/foods/${id}/like`)),
  unlike: (id) => data(api.delete(`/foods/${id}/like`)),
  save: (id) => data(api.put(`/foods/${id}/save`)),
  unsave: (id) => data(api.delete(`/foods/${id}/save`)),
}

export const exerciseApi = {
  /** One page. Params: q, type, difficulty, minCalo, maxCalo, maxTime, author, liked, saved, sort, page, size. */
  find: (params) => data(api.get('/exercises', { params })),
  findAll: () => allPages('/exercises'),
  /** Counts for the filter chips: { total, types, difficulties, calories }. Same params as find, without paging. */
  facets: (params) => data(api.get('/exercises/facets', { params })),
  findById: (id) => data(api.get(`/exercises/${id}`)),
  create: (body) => data(api.post('/exercises', body)),
  update: (id, body) => data(api.put(`/exercises/${id}`, body)),
  remove: (id) => api.delete(`/exercises/${id}`),
  like: (id) => data(api.put(`/exercises/${id}/like`)),
  unlike: (id) => data(api.delete(`/exercises/${id}/like`)),
  save: (id) => data(api.put(`/exercises/${id}/save`)),
  unsave: (id) => data(api.delete(`/exercises/${id}/save`)),
}

export const planApi = {
  findMine: () => data(api.get('/plans')),
  findById: (id) => data(api.get(`/plans/${id}`)),
  create: (body) => data(api.post('/plans', body)),
  /** Changes name, description or status; fields left out stay as they are. */
  update: (id, body) => data(api.patch(`/plans/${id}`, body)),
  /** Copies a plan with its items (not ticked) to start on another date: body { dayStart, planName? }. */
  duplicate: (id, body) => data(api.post(`/plans/${id}/duplicate`, body)),
  remove: (id) => api.delete(`/plans/${id}`),
  findDays: (id) => data(api.get(`/plans/${id}/days`)),
  /** Note and extra calories (extraCaloIn, extraCaloOut) of a day; returns the day. */
  updateDay: (planId, dayId, body) => data(api.put(`/plans/${planId}/days/${dayId}`, body)),
  /** Adds a meal ({ kind: 'MEAL', refId: foodId, mealType, servings }) or a workout ({ kind: 'WORKOUT', refId, minutes }); returns the day. */
  addItem: (planId, dayId, body) => data(api.post(`/plans/${planId}/days/${dayId}/items`, body)),
  /** Changes { done, skipped, mealType, servings, minutes, time, note } or moves the item to another day (dayId); returns that day. */
  updateItem: (planId, dayId, itemId, body) => data(api.patch(`/plans/${planId}/days/${dayId}/items/${itemId}`, body)),
  removeItem: (planId, dayId, itemId) => data(api.delete(`/plans/${planId}/days/${dayId}/items/${itemId}`)),
}

export const statsApi = {
  /** Today's calories, items to do (with planId/dayId to tick them), next item, remaining calories and streak. */
  today: () => data(api.get('/users/me/stats/today')),
  /** One entry per day plus a summary; dates as YYYY-MM-DD, default the last 7 days, at most 366 days. */
  range: (from, to) => data(api.get('/users/me/stats', { params: { from, to } })),
}

export const mediaApi = {
  /** Uploads an image (JPEG, PNG or WebP, max 5 MB) and returns its URL. */
  uploadImage: async (file) => {
    const form = new FormData()
    form.append('image', file)
    const stored = await data(api.post('/media/images', form))
    return stored.url
  },
}

/** Follow, profiles and privacy (docs/api/social-v1.yaml, phase 1). Lists are cursor pages: { items, nextCursor, hasNext }. */
export const socialApi = {
  /** ProfileResponse: counts, relationship to me and what I may open (canView). */
  profile: (id) => data(api.get(`/users/${id}/profile`)),
  /** Follows, or asks to for a private account. Returns { followState, followerCount }. */
  follow: (id) => data(api.put(`/users/${id}/follow`)),
  /** Unfollows or cancels a pending request. Returns { followState, followerCount }. */
  unfollow: (id) => data(api.delete(`/users/${id}/follow`)),
  removeFollower: (id) => api.delete(`/users/me/followers/${id}`),
  /** Params: cursor, size, q. */
  followers: (id, params) => data(api.get(`/users/${id}/followers`, { params })),
  following: (id, params) => data(api.get(`/users/${id}/following`, { params })),
  /** Plans of a user that I may see, newest first (PageResponse; phase 2). */
  userPlans: (id, params) => data(api.get(`/users/${id}/plans`, { params })),
  /** New foods, exercises and plans of people I follow: cursor page of FeedItem. Params: cursor, size, type. */
  feed: (params) => data(api.get('/feed', { params })),
  /** PUBLIC plans of everyone (PageResponse). Params: page, size, sort = POPULAR | NEWEST. */
  explorePlans: (params) => data(api.get('/explore/plans', { params })),
  /** People to follow: UserCard[]. */
  suggestions: (size = 5) => data(api.get('/users/suggestions', { params: { size } })),
  /** Phase 4. Cursor page of Notification. */
  notifications: (params) => data(api.get('/notifications', { params })),
  unreadCount: () => data(api.get('/notifications/unread-count')).then((result) => result.count),
  /** No ids marks all read. */
  markRead: (ids) => api.post('/notifications/read', ids?.length ? { ids } : {}),
  followRequests: (params) => data(api.get('/users/me/follow-requests', { params })),
  acceptRequest: (id) => api.put(`/users/me/follow-requests/${id}`),
  declineRequest: (id) => api.delete(`/users/me/follow-requests/${id}`),
  block: (id) => api.put(`/users/${id}/block`),
  unblock: (id) => api.delete(`/users/${id}/block`),
  blocks: (params) => data(api.get('/users/me/blocks', { params })),
  privacy: () => data(api.get('/users/me/privacy')),
  updatePrivacy: (settings) => data(api.put('/users/me/privacy', settings)),
}
