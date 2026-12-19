import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { exerciseApi, foodApi, planApi, statsApi, userApi } from './endpoints'

/**
 * Query keys in one place, so a mutation can invalidate exactly what it changed:
 * queryClient.invalidateQueries({ queryKey: keys.plans.all }) refreshes every plan query.
 */
export const keys = {
  foods: {
    all: ['foods'],
    list: (params) => ['foods', 'list', params],
    detail: (id) => ['foods', 'detail', id],
  },
  exercises: {
    all: ['exercises'],
    list: (params) => ['exercises', 'list', params],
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

/** One page of foods; keeps showing the previous page while the next loads (no flicker when filtering). */
export const useFoods = (params) =>
  useQuery({ queryKey: keys.foods.list(params), queryFn: () => foodApi.find(params), placeholderData: keepPreviousData })

export const useFood = (id) =>
  useQuery({ queryKey: keys.foods.detail(id), queryFn: () => foodApi.findById(id), enabled: Boolean(id) })

export const useExercises = (params) =>
  useQuery({ queryKey: keys.exercises.list(params), queryFn: () => exerciseApi.find(params), placeholderData: keepPreviousData })

export const useExercise = (id) =>
  useQuery({ queryKey: keys.exercises.detail(id), queryFn: () => exerciseApi.findById(id), enabled: Boolean(id) })

export const useMyPlans = () => useQuery({ queryKey: keys.plans.mine(), queryFn: planApi.findMine })

export const usePlanDays = (planId) =>
  useQuery({ queryKey: keys.plans.days(planId), queryFn: () => planApi.findDays(planId), enabled: Boolean(planId) })

export const useTodayStats = () => useQuery({ queryKey: keys.stats.today(), queryFn: statsApi.today })

export const useStatsRange = (from, to) =>
  useQuery({ queryKey: keys.stats.range(from, to), queryFn: () => statsApi.range(from, to) })

export const useEnergy = () => useQuery({ queryKey: keys.me.energy(), queryFn: userApi.energy })
