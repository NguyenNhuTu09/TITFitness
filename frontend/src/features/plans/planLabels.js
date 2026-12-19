import { CheckCircle2, CircleDot, Clock3 } from 'lucide-react'
import { planPhase } from '../../lib/dates'

export const STATUS = {
  IN_PROGRESS: { label: 'Đang thực hiện', tone: 'accent', icon: CircleDot },
  COMPLETED: { label: 'Đã hoàn thành', tone: 'success', icon: CheckCircle2 },
}

export const UPCOMING = { label: 'Sắp bắt đầu', tone: 'neutral', icon: Clock3 }

export const MEAL_LABEL = { BREAKFAST: 'Bữa sáng', LUNCH: 'Bữa trưa', DINNER: 'Bữa tối', SNACK: 'Bữa phụ' }

/** Quick lengths in the create form. */
export const DURATIONS = [
  { days: 7, label: '1 tuần' },
  { days: 14, label: '2 tuần' },
  { days: 28, label: '4 tuần' },
]

/** The badge of a plan: its status, or "Sắp bắt đầu" before its first day. */
export const planBadge = (plan) =>
  plan.status === 'IN_PROGRESS' && planPhase(plan) === 'upcoming' ? UPCOMING : STATUS[plan.status] ?? STATUS.IN_PROGRESS
