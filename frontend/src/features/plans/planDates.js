/** Date helpers for plans. Dates are ISO strings (YYYY-MM-DD) in the user's time zone, like the API's. */

export const todayIso = () => new Date().toLocaleDateString('sv-SE')

/** The ISO date `days` after `iso` (negative goes back). Noon avoids daylight-saving edge cases. */
export const addDays = (iso, days) => {
  const date = new Date(`${iso}T12:00:00`)
  date.setDate(date.getDate() + days)
  return date.toLocaleDateString('sv-SE')
}

/** Number of days from `from` to `to`, both included. */
export const daysBetween = (from, to) =>
  Math.round((new Date(`${to}T12:00:00`) - new Date(`${from}T12:00:00`)) / 86_400_000) + 1

/** 15/12 */
export const shortDate = (iso) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`

/** "08:30:00" or "08:30" → "08:30" */
export const shortTime = (time) => (time ? String(time).slice(0, 5) : '')

/** Where a plan stands today: 'upcoming', 'current' or 'past' (by its dates, whatever its status). */
export const planPhase = (plan, today = todayIso()) =>
  today < plan.dayStart ? 'upcoming' : today > plan.dayEnd ? 'past' : 'current'

/** Splits the days into weeks of seven, counted from the plan's first day. */
export const toWeeks = (days) => {
  const weeks = []
  for (let i = 0; i < days.length; i += 7) weeks.push(days.slice(i, i + 7))
  return weeks
}

const WEEKDAYS = ['Chủ nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7']

/** "Thứ 2" … "Chủ nhật" */
export const weekday = (iso) => WEEKDAYS[new Date(`${iso}T12:00:00`).getDay()]

/** "09/12 – 15/12/2026", or both years when the range crosses a new year. */
export const dateRange = (from, to) =>
  from.slice(0, 4) === to.slice(0, 4)
    ? `${shortDate(from)} – ${shortDate(to)}/${to.slice(0, 4)}`
    : `${shortDate(from)}/${from.slice(0, 4)} – ${shortDate(to)}/${to.slice(0, 4)}`
