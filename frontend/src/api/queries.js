import { keepPreviousData, useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { exerciseApi, foodApi, planApi, statsApi, userApi } from './endpoints'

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

export const usePlanDays = (planId) =>
  useQuery({ queryKey: keys.plans.days(planId), queryFn: () => planApi.findDays(planId), enabled: Boolean(planId) })

/** Adds a meal or workout to a plan day; refreshes that plan and today's stats. */
export const useAddPlanItem = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ planId, dayId, body }) => planApi.addItem(planId, dayId, body),
    onSuccess: (_day, { planId }) => {
      queryClient.invalidateQueries({ queryKey: keys.plans.days(planId) })
      queryClient.invalidateQueries({ queryKey: keys.plans.mine() })
      queryClient.invalidateQueries({ queryKey: keys.stats.all })
    },
  })
}

export const useTodayStats = () => useQuery({ queryKey: keys.stats.today(), queryFn: statsApi.today })

export const useStatsRange = (from, to) =>
  useQuery({ queryKey: keys.stats.range(from, to), queryFn: () => statsApi.range(from, to) })

export const useEnergy = () => useQuery({ queryKey: keys.me.energy(), queryFn: userApi.energy })
