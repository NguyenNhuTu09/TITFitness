import { keepPreviousData, useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { exerciseApi, foodApi, planApi, socialApi, statsApi, userApi } from './endpoints'

/**
 * Query keys in one place, so a mutation can invalidate exactly what it changed:
 * queryClient.invalidateQueries({ queryKey: keys.plans.all }) refreshes every plan query.
 */
export const keys = {
  foods: {
    all: ['foods'],
    list: (params) => ['foods', 'list', params],
    infinite: (params) => ['foods', 'infinite', params],
    facets: (params) => ['foods', 'facets', params],
    detail: (id) => ['foods', 'detail', id],
  },
  exercises: {
    all: ['exercises'],
    list: (params) => ['exercises', 'list', params],
    infinite: (params) => ['exercises', 'infinite', params],
    facets: (params) => ['exercises', 'facets', params],
    detail: (id) => ['exercises', 'detail', id],
  },
  plans: {
    all: ['plans'],
    mine: () => ['plans', 'mine'],
    detail: (planId) => ['plans', 'detail', planId],
    days: (planId) => ['plans', 'days', planId],
  },
  stats: {
    all: ['stats'],
    today: () => ['stats', 'today'],
    range: (from, to) => ['stats', 'range', from, to],
  },
  me: {
    body: () => ['me', 'body'],
    energy: () => ['me', 'energy'],
    logs: (from, to) => ['me', 'logs', from, to],
  },
  users: {
    detail: (id) => ['users', 'detail', id],
  },
  social: {
    all: ['social'],
    profile: (id) => ['social', 'profile', id],
    /** `list` is 'followers' or 'following'. */
    list: (id, list, q) => ['social', list, id, q ?? ''],
    privacy: () => ['social', 'privacy'],
    plans: (id) => ['social', 'plans', id],
    feed: (type) => ['social', 'feed', type ?? 'ALL'],
    explore: (sort) => ['social', 'explore', sort],
    suggestions: (size) => ['social', 'suggestions', size],
    notifications: () => ['social', 'notifications', 'list'],
    unread: () => ['social', 'notifications', 'unread'],
    requests: () => ['social', 'requests'],
    blocks: () => ['social', 'blocks'],
  },
}

/** API and cache keys of the two catalogs, so library code can work with either. */
export const catalogs = {
  food: { api: foodApi, keys: keys.foods },
  exercise: { api: exerciseApi, keys: keys.exercises },
}

/** One page of foods; keeps showing the previous page while the next loads (no flicker when filtering). */
export const useFoods = (params) =>
  useQuery({ queryKey: keys.foods.list(params), queryFn: () => foodApi.find(params), placeholderData: keepPreviousData })

export const useFood = (id) =>
  useQuery({ queryKey: keys.foods.detail(id), queryFn: () => foodApi.findById(id), enabled: Boolean(id) })

export const useExercises = (params) =>
  useQuery({ queryKey: keys.exercises.list(params), queryFn: () => exerciseApi.find(params), placeholderData: keepPreviousData })

export const useExercise = (id) =>
  useQuery({ queryKey: keys.exercises.detail(id), queryFn: () => exerciseApi.findById(id), enabled: Boolean(id) })

/** A catalog list loaded page by page ("Xem thêm"); `kind` is 'food' or 'exercise'. */
export const useCatalogPages = (kind, params, pageSize = 12) => {
  const { api, keys: catalogKeys } = catalogs[kind]
  return useInfiniteQuery({
    queryKey: catalogKeys.infinite({ ...params, size: pageSize }),
    queryFn: ({ pageParam }) => api.find({ ...params, page: pageParam, size: pageSize }),
    initialPageParam: 0,
    getNextPageParam: (last) => (last.hasNext ? last.page + 1 : undefined),
    placeholderData: keepPreviousData,
  })
}

/** Counts for the filter chips under the given filters. */
export const useCatalogFacets = (kind, params) => {
  const { api, keys: catalogKeys } = catalogs[kind]
  return useQuery({ queryKey: catalogKeys.facets(params), queryFn: () => api.facets(params), placeholderData: keepPreviousData })
}

export const useCatalogItem = (kind, id) => {
  const { api, keys: catalogKeys } = catalogs[kind]
  return useQuery({ queryKey: catalogKeys.detail(id), queryFn: () => api.findById(id), enabled: Boolean(id) })
}

/** Applies `change` to the item with this id wherever it is cached: detail, plain pages and infinite pages. */
const patchCachedItem = (queryClient, prefix, id, change) => {
  queryClient.setQueriesData({ queryKey: prefix }, (data) => {
    if (!data) return data
    if (data.id === id) return change(data)
    const patchItems = (page) => ({ ...page, items: page.items.map((item) => (item.id === id ? change(item) : item)) })
    if (Array.isArray(data.pages)) return { ...data, pages: data.pages.map(patchItems) }
    if (Array.isArray(data.items)) return patchItems(data)
    return data
  })
}

/**
 * Like / save that updates every cached copy of the item at once (optimistic) and rolls back if the server refuses.
 * mutate({ id, reaction: 'like' | 'save', on: true | false })
 */
export const useReaction = (kind) => {
  const queryClient = useQueryClient()
  const { api, keys: catalogKeys } = catalogs[kind]
  return useMutation({
    mutationFn: ({ id, reaction, on }) => {
      if (reaction === 'like') return on ? api.like(id) : api.unlike(id)
      return on ? api.save(id) : api.unsave(id)
    },
    onMutate: async ({ id, reaction, on }) => {
      await queryClient.cancelQueries({ queryKey: catalogKeys.all })
      const snapshot = queryClient.getQueriesData({ queryKey: catalogKeys.all })
      patchCachedItem(queryClient, catalogKeys.all, id, (item) => reaction === 'like'
        ? { ...item, likedByMe: on, likeCount: Math.max(0, item.likeCount + (on ? 1 : -1)) }
        : { ...item, savedByMe: on, saveCount: Math.max(0, item.saveCount + (on ? 1 : -1)) })
      return { snapshot }
    },
    onError: (_error, _variables, context) => {
      context?.snapshot.forEach(([key, data]) => queryClient.setQueryData(key, data))
    },
    onSuccess: (counts, { id }) => {
      // The server's numbers win (someone else may have liked it meanwhile).
      patchCachedItem(queryClient, catalogKeys.all, id, (item) => ({
        ...item, likeCount: counts.likeCount, saveCount: counts.saveCount, likedByMe: counts.liked, savedByMe: counts.saved,
      }))
    },
  })
}

/** Creates (no id) or replaces a food or exercise: mutate({ id?, body }); returns the saved item. */
export const useSaveCatalogItem = (kind) => {
  const queryClient = useQueryClient()
  const { api, keys: catalogKeys } = catalogs[kind]
  return useMutation({
    mutationFn: ({ id, body }) => (id ? api.update(id, body) : api.create(body)),
    onSuccess: (item) => {
      queryClient.setQueryData(catalogKeys.detail(item.id), item)
      queryClient.invalidateQueries({ queryKey: catalogKeys.all, predicate: (query) => query.queryKey[1] !== 'detail' })
    },
  })
}

/** Deletes a food or exercise and refreshes the lists and counts. */
export const useDeleteCatalogItem = (kind) => {
  const queryClient = useQueryClient()
  const { api, keys: catalogKeys } = catalogs[kind]
  return useMutation({
    mutationFn: (id) => api.remove(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: catalogKeys.all }),
  })
}

export const useMyPlans = () => useQuery({ queryKey: keys.plans.mine(), queryFn: planApi.findMine })

export const usePlan = (planId) =>
  useQuery({ queryKey: keys.plans.detail(planId), queryFn: () => planApi.findById(planId), enabled: Boolean(planId) })

export const usePlanDays = (planId) =>
  useQuery({ queryKey: keys.plans.days(planId), queryFn: () => planApi.findDays(planId), enabled: Boolean(planId) })

/** After a plan's items change: its progress (list and detail) and the stats are out of date. */
const refreshPlanSummaries = (queryClient, planId) => {
  queryClient.invalidateQueries({ queryKey: keys.plans.mine() })
  if (planId) queryClient.invalidateQueries({ queryKey: keys.plans.detail(planId) })
  queryClient.invalidateQueries({ queryKey: keys.stats.all })
}

/** Creates a plan (POST { planName, dayStart, dayEnd, descPlan }) and returns it. */
export const useCreatePlan = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: planApi.create,
    onSuccess: (plan) => {
      queryClient.setQueryData(keys.plans.detail(plan.id), plan)
      queryClient.invalidateQueries({ queryKey: keys.plans.mine() })
      queryClient.invalidateQueries({ queryKey: ['social', 'plans'] })
    },
  })
}

/** Renames a plan, changes its description or status: mutate({ planId, changes }). */
export const useUpdatePlan = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ planId, changes }) => planApi.update(planId, changes),
    onSuccess: (plan) => {
      queryClient.setQueryData(keys.plans.detail(plan.id), plan)
      queryClient.invalidateQueries({ queryKey: keys.plans.mine() })
      queryClient.invalidateQueries({ queryKey: ['social', 'plans'] })
    },
  })
}

/** Copies a plan to start on another date: mutate({ planId, dayStart, planName? }); returns the copy. */
export const useDuplicatePlan = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ planId, ...body }) => planApi.duplicate(planId, body),
    onSuccess: (_copy, { planId }) => {
      refreshPlanSummaries(queryClient)
      // Someone else's plan now has one more copy.
      queryClient.invalidateQueries({ queryKey: keys.plans.detail(planId) })
      queryClient.invalidateQueries({ queryKey: ['social', 'plans'] })
    },
  })
}

export const useDeletePlan = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (planId) => planApi.remove(planId),
    onSuccess: (_result, planId) => {
      queryClient.removeQueries({ queryKey: keys.plans.detail(planId) })
      queryClient.removeQueries({ queryKey: keys.plans.days(planId) })
      refreshPlanSummaries(queryClient)
    },
  })
}

/** Puts the day the server returned in place of the cached one. */
const replaceCachedDay = (queryClient, planId, day) => {
  queryClient.setQueryData(keys.plans.days(planId), (days) => days?.map((d) => (d.id === day.id ? day : d)))
}

/** Adds a meal or workout to a plan day; refreshes that plan and today's stats. */
export const useAddPlanItem = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ planId, dayId, body }) => planApi.addItem(planId, dayId, body),
    onSuccess: (day, { planId }) => {
      if (queryClient.getQueryData(keys.plans.days(planId))) replaceCachedDay(queryClient, planId, day)
      else queryClient.invalidateQueries({ queryKey: keys.plans.days(planId) })
      refreshPlanSummaries(queryClient, planId)
    },
  })
}

/** Note and extra calories of a day: mutate({ planId, dayId, body: { note, extraCaloIn, extraCaloOut } }). */
export const useUpdatePlanDay = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ planId, dayId, body }) => planApi.updateDay(planId, dayId, body),
    onSuccess: (day, { planId }) => {
      replaceCachedDay(queryClient, planId, day)
      refreshPlanSummaries(queryClient, planId)
    },
  })
}

const sumCalories = (items, kind, doneOnly) => items
  .filter((item) => item.kind === kind && (doneOnly ? item.done : !item.skipped))
  .reduce((total, item) => total + (item.calories ?? 0), 0)

/** Recomputes a day's totals from its items, the same way the server does (DayPlanResponse), for optimistic updates. */
export const withDayTotals = (day) => ({
  ...day,
  caloIn: day.extraCaloIn + sumCalories(day.items, 'MEAL', true),
  caloOut: day.extraCaloOut + sumCalories(day.items, 'WORKOUT', true),
  plannedCaloIn: day.extraCaloIn + sumCalories(day.items, 'MEAL', false),
  plannedCaloOut: day.extraCaloOut + sumCalories(day.items, 'WORKOUT', false),
  itemCount: day.items.filter((item) => !item.skipped).length,
  doneCount: day.items.filter((item) => item.done).length,
  skippedCount: day.items.filter((item) => item.skipped).length,
})

/** The local guess of an item after `changes`; calories follow the amount (calories per serving or minute stay the same). */
const applyItemChanges = (item, changes) => {
  const next = { ...item, ...changes }
  if (changes.done) next.skipped = false
  if (changes.skipped) next.done = false
  if (changes.servings != null && item.servings) next.calories = Math.round(item.calories / item.servings * changes.servings)
  if (changes.minutes != null && item.minutes) next.calories = Math.round(item.calories / item.minutes * changes.minutes)
  delete next.dayId
  return next
}

/**
 * Ticks, skips, edits or moves (changes.dayId) an item, updating the board at once and rolling back if the server refuses.
 * mutate({ planId, dayId, itemId, changes })
 */
export const useUpdatePlanItem = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ planId, dayId, itemId, changes }) => planApi.updateItem(planId, dayId, itemId, changes),
    onMutate: async ({ planId, dayId, itemId, changes }) => {
      const key = keys.plans.days(planId)
      await queryClient.cancelQueries({ queryKey: key })
      const snapshot = queryClient.getQueryData(key)
      const item = snapshot?.find((d) => d.id === dayId)?.items.find((i) => i.id === itemId)
      if (item) {
        const target = changes.dayId ?? dayId
        const updated = applyItemChanges(item, changes)
        queryClient.setQueryData(key, snapshot.map((day) => {
          if (day.id !== dayId && day.id !== target) return day
          let items = day.id === dayId ? day.items.filter((i) => i.id !== itemId) : day.items
          if (day.id === target) items = day.id === dayId ? day.items.map((i) => (i.id === itemId ? updated : i)) : [...items, updated]
          return withDayTotals({ ...day, items })
        }))
      }
      return { snapshot }
    },
    onError: (_error, { planId }, context) => {
      if (context?.snapshot) queryClient.setQueryData(keys.plans.days(planId), context.snapshot)
    },
    onSuccess: (day, { planId, changes }) => {
      replaceCachedDay(queryClient, planId, day)
      // A move returns the target day only; the source day comes from a refetch.
      if (changes.dayId) queryClient.invalidateQueries({ queryKey: keys.plans.days(planId) })
      refreshPlanSummaries(queryClient, planId)
    },
  })
}

/** Removes an item at once and puts it back if the server refuses: mutate({ planId, dayId, itemId }). */
export const useRemovePlanItem = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ planId, dayId, itemId }) => planApi.removeItem(planId, dayId, itemId),
    onMutate: async ({ planId, dayId, itemId }) => {
      const key = keys.plans.days(planId)
      await queryClient.cancelQueries({ queryKey: key })
      const snapshot = queryClient.getQueryData(key)
      queryClient.setQueryData(key, snapshot?.map((day) => (day.id === dayId
        ? withDayTotals({ ...day, items: day.items.filter((i) => i.id !== itemId) })
        : day)))
      return { snapshot }
    },
    onError: (_error, { planId }, context) => {
      if (context?.snapshot) queryClient.setQueryData(keys.plans.days(planId), context.snapshot)
    },
    onSuccess: (day, { planId }) => {
      replaceCachedDay(queryClient, planId, day)
      refreshPlanSummaries(queryClient, planId)
    },
  })
}

export const useTodayStats = () => useQuery({ queryKey: keys.stats.today(), queryFn: statsApi.today })

export const useStatsRange = (from, to) =>
  useQuery({ queryKey: keys.stats.range(from, to), queryFn: () => statsApi.range(from, to) })

/**
 * Ticks or unticks an item from the dashboard: the today view changes at once, the server's numbers follow.
 * mutate({ planId, dayId, itemId, done })
 */
export const useTickTodayItem = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ planId, dayId, itemId, done }) => planApi.updateItem(planId, dayId, itemId, { done }),
    onMutate: async ({ itemId, done }) => {
      const key = keys.stats.today()
      await queryClient.cancelQueries({ queryKey: key })
      const snapshot = queryClient.getQueryData(key)
      if (snapshot) {
        queryClient.setQueryData(key, {
          ...snapshot,
          items: snapshot.items.map((entry) => (entry.item.id === itemId
            ? { ...entry, item: { ...entry.item, done, skipped: done ? false : entry.item.skipped } }
            : entry)),
        })
      }
      return { snapshot }
    },
    onError: (_error, _variables, context) => {
      if (context?.snapshot) queryClient.setQueryData(keys.stats.today(), context.snapshot)
    },
    onSettled: (_day, _error, { planId }) => {
      queryClient.invalidateQueries({ queryKey: keys.stats.all })
      queryClient.invalidateQueries({ queryKey: keys.plans.days(planId) })
      queryClient.invalidateQueries({ queryKey: keys.plans.mine() })
      queryClient.invalidateQueries({ queryKey: keys.plans.detail(planId) })
    },
  })
}

/** After a weight entry changes: the latest weight feeds the body profile, the energy target and the stats. */
const refreshWeight = (queryClient) => {
  queryClient.invalidateQueries({ queryKey: keys.stats.all })
  queryClient.invalidateQueries({ queryKey: ['me'] })
}

/** Logs today's weight (logging again the same day replaces it). */
export const useLogWeight = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (weightKg) => userApi.logWeight({ weightKg }),
    onSuccess: () => refreshWeight(queryClient),
  })
}

export const useBodyLogs = (from, to) =>
  useQuery({ queryKey: keys.me.logs(from, to), queryFn: () => userApi.bodyLogs(from, to), placeholderData: keepPreviousData })

export const useDeleteBodyLog = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id) => userApi.deleteBodyLog(id),
    onSuccess: () => refreshWeight(queryClient),
  })
}

export const useBody = () => useQuery({ queryKey: keys.me.body(), queryFn: userApi.body })

/** Name, user name and avatar anyone may see. */
export const usePublicUser = (id) =>
  useQuery({ queryKey: keys.users.detail(id), queryFn: () => userApi.findById(id), enabled: Boolean(id) })

/** Saves the body profile (PUT: every field is replaced) and refreshes what depends on it. */
export const useUpdateBody = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: userApi.updateBody,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: keys.me.body() })
      queryClient.invalidateQueries({ queryKey: keys.me.energy() })
      queryClient.invalidateQueries({ queryKey: keys.stats.all })
    },
  })
}

export const useEnergy = () => useQuery({ queryKey: keys.me.energy(), queryFn: userApi.energy })

// ---------- Social: follow, profiles, privacy (docs/api/social-v1.yaml) ----------

export const useProfile = (id) =>
  useQuery({ queryKey: keys.social.profile(id), queryFn: () => socialApi.profile(id), enabled: Boolean(id) })

/** Followers or following of a user (`list`: 'followers' | 'following'), loaded a page at a time; `q` filters by name. */
export const useFollowList = (id, list, q, { enabled = true } = {}) =>
  useInfiniteQuery({
    queryKey: keys.social.list(id, list, q),
    queryFn: ({ pageParam }) => socialApi[list](id, { cursor: pageParam ?? undefined, size: 20, q: q || undefined }),
    initialPageParam: null,
    getNextPageParam: (last) => (last.hasNext ? last.nextCursor : undefined),
    enabled: Boolean(id) && enabled,
    placeholderData: keepPreviousData,
  })

/** Sets followState of `userId` in every cached profile and follow list, and returns how to undo it. */
const patchFollowState = (queryClient, userId, followState, followerCount) => {
  const snapshots = queryClient.getQueriesData({ queryKey: keys.social.all })
  queryClient.setQueriesData({ queryKey: keys.social.all }, (data) => {
    if (!data) return data
    if (Array.isArray(data)) {
      return data.map((card) => (card?.id === userId && 'followState' in card
        ? { ...card, followState, followerCount: followerCount ?? card.followerCount }
        : card))
    }
    if (data.pages) {
      return {
        ...data,
        pages: data.pages.map((page) => ({
          ...page,
          items: page.items?.map((card) => (card.id === userId && 'followState' in card
            ? { ...card, followState, followerCount: followerCount ?? card.followerCount }
            : card)),
        })),
      }
    }
    if (data.relationship && data.id === userId) {
      return {
        ...data,
        relationship: { ...data.relationship, followState },
        counts: { ...data.counts, followers: followerCount ?? data.counts.followers },
      }
    }
    return data
  })
  return () => snapshots.forEach(([key, value]) => queryClient.setQueryData(key, value))
}

/** Plus or minus one follower, as the optimistic count while the request runs. */
const guessFollowers = (queryClient, userId, from, to) => {
  const current = queryClient.getQueryData(keys.social.profile(userId))?.counts.followers
  if (current == null) return undefined
  return current + (to === 'FOLLOWING' ? 1 : 0) - (from === 'FOLLOWING' ? 1 : 0)
}

/**
 * Follows or unfollows at once on screen: mutate({ userId, follow: true | false, privateAccount, from }).
 * Following a private account shows "Đã gửi yêu cầu" (PENDING). Rolled back if the server refuses.
 */
export const useFollow = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ userId, follow }) => (follow ? socialApi.follow(userId) : socialApi.unfollow(userId)),
    onMutate: async ({ userId, follow, privateAccount, from = 'NONE' }) => {
      await queryClient.cancelQueries({ queryKey: keys.social.all })
      const next = follow ? (privateAccount ? 'PENDING' : 'FOLLOWING') : 'NONE'
      return { undo: patchFollowState(queryClient, userId, next, guessFollowers(queryClient, userId, from, next)) }
    },
    onError: (_error, _vars, context) => context?.undo(),
    onSuccess: (result, { userId }) => {
      patchFollowState(queryClient, userId, result.followState, result.followerCount)
    },
    onSettled: () => {
      // My own "following" count and lists changed; the other profile already has the server's numbers.
      queryClient.invalidateQueries({ queryKey: keys.social.all, refetchType: 'none' })
      // The feed shows (or stops showing) that person's posts.
      queryClient.invalidateQueries({ queryKey: ['social', 'feed'] })
    },
  })
}

/** Removes someone from my followers. */
export const useRemoveFollower = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (userId) => socialApi.removeFollower(userId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: keys.social.all }),
  })
}

export const usePrivacy = () => useQuery({ queryKey: keys.social.privacy(), queryFn: socialApi.privacy })

export const useUpdatePrivacy = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: socialApi.updatePrivacy,
    onSuccess: (settings) => {
      queryClient.setQueryData(keys.social.privacy(), settings)
      queryClient.invalidateQueries({ queryKey: keys.social.all, refetchType: 'none' })
    },
  })
}

/** Plans of a user that I may see (phase 2), a page at a time. */
export const useUserPlans = (id, { enabled = true } = {}) =>
  useInfiniteQuery({
    queryKey: keys.social.plans(id),
    queryFn: ({ pageParam }) => socialApi.userPlans(id, { page: pageParam, size: 12 }),
    initialPageParam: 0,
    getNextPageParam: (last) => (last.hasNext ? last.page + 1 : undefined),
    enabled: Boolean(id) && enabled,
  })

/** The feed, a cursor page at a time; `type` is FOOD, EXERCISE, PLAN or empty for all. */
export const useFeed = (type) =>
  useInfiniteQuery({
    queryKey: keys.social.feed(type),
    queryFn: ({ pageParam }) => socialApi.feed({ cursor: pageParam ?? undefined, size: 10, type: type || undefined }),
    initialPageParam: null,
    getNextPageParam: (last) => (last.hasNext ? last.nextCursor : undefined),
  })

/** Khám phá: public plans of everyone, POPULAR (most copied) or NEWEST. */
export const useExplorePlans = (sort) =>
  useInfiniteQuery({
    queryKey: keys.social.explore(sort),
    queryFn: ({ pageParam }) => socialApi.explorePlans({ page: pageParam, size: 12, sort }),
    initialPageParam: 0,
    getNextPageParam: (last) => (last.hasNext ? last.page + 1 : undefined),
    placeholderData: keepPreviousData,
  })

export const useSuggestions = (size = 5) =>
  useQuery({ queryKey: keys.social.suggestions(size), queryFn: () => socialApi.suggestions(size), staleTime: 5 * 60_000 })

const cursorList = (key, fetchPage, size = 20) => ({
  queryKey: key,
  queryFn: ({ pageParam }) => fetchPage({ cursor: pageParam ?? undefined, size }),
  initialPageParam: null,
  getNextPageParam: (last) => (last.hasNext ? last.nextCursor : undefined),
})

export const useNotifications = () => useInfiniteQuery(cursorList(keys.social.notifications(), socialApi.notifications))

/**
 * Unread notifications for the bell. While the WebSocket is down (`poll`), asks every 60 s, as the contract's
 * client-fallback says; while it is up, pushes keep the number current.
 */
export const useUnreadCount = ({ poll = true, enabled = true } = {}) =>
  useQuery({
    queryKey: keys.social.unread(),
    queryFn: socialApi.unreadCount,
    refetchInterval: poll ? 60_000 : false,
    refetchIntervalInBackground: false,
    enabled,
  })

/** Marks some (ids) or all (no ids) notifications read, at once on screen. */
export const useMarkRead = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (ids) => socialApi.markRead(ids),
    onMutate: (ids) => {
      const only = ids?.length ? new Set(ids) : null
      queryClient.setQueryData(keys.social.notifications(), (data) => data && {
        ...data,
        pages: data.pages.map((page) => ({ ...page, items: page.items.map((n) => (!only || only.has(n.id) ? { ...n, read: true } : n)) })),
      })
      queryClient.setQueryData(keys.social.unread(), (count) => (only ? Math.max(0, (count ?? 0) - only.size) : 0))
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: keys.social.unread() }),
  })
}

export const useFollowRequests = ({ enabled = true } = {}) =>
  useInfiniteQuery({ ...cursorList(keys.social.requests(), socialApi.followRequests), enabled })

/** Accepts (accept: true) or declines a follow request: mutate({ userId, accept }). */
export const useAnswerRequest = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ userId, accept }) => (accept ? socialApi.acceptRequest(userId) : socialApi.declineRequest(userId)),
    onSuccess: (_result, { userId }) => {
      queryClient.setQueryData(keys.social.requests(), (data) => data && {
        ...data, pages: data.pages.map((page) => ({ ...page, items: page.items.filter((card) => card.id !== userId) })),
      })
      queryClient.invalidateQueries({ queryKey: keys.social.all, refetchType: 'none' })
    },
  })
}

export const useBlocks = () => useInfiniteQuery(cursorList(keys.social.blocks(), socialApi.blocks))

/** Blocks or unblocks: mutate({ userId, block: true | false }). Blocking also ends follows both ways. */
export const useBlock = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ userId, block }) => (block ? socialApi.block(userId) : socialApi.unblock(userId)),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: keys.social.all }),
  })
}
