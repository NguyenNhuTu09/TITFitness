import { describe, expect, it } from 'vitest'
import { addDays, dateRange, daysBetween, planPhase, shortDate, shortTime, toWeeks, weekday } from './dates'

describe('dates', () => {
  it('adds days across months and years', () => {
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02')
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
  })

  it('counts days with both ends included', () => {
    expect(daysBetween('2026-12-01', '2026-12-01')).toBe(1)
    expect(daysBetween('2026-12-01', '2026-12-07')).toBe(7)
  })

  it('formats short dates and times', () => {
    expect(shortDate('2026-12-09')).toBe('09/12')
    expect(shortTime('08:30:00')).toBe('08:30')
    expect(shortTime(null)).toBe('')
  })

  it('shows the year once unless the range crosses a new year', () => {
    expect(dateRange('2026-12-09', '2026-12-15')).toBe('09/12 – 15/12/2026')
    expect(dateRange('2026-12-28', '2027-01-03')).toBe('28/12/2026 – 03/01/2027')
  })

  it('tells where a plan stands by its dates', () => {
    const plan = { dayStart: '2026-12-10', dayEnd: '2026-12-20' }
    expect(planPhase(plan, '2026-12-09')).toBe('upcoming')
    expect(planPhase(plan, '2026-12-10')).toBe('current')
    expect(planPhase(plan, '2026-12-21')).toBe('past')
  })

  it('splits days into weeks of seven', () => {
    const weeks = toWeeks(Array.from({ length: 10 }, (_, i) => i))
    expect(weeks.map((week) => week.length)).toEqual([7, 3])
  })

  it('names the weekday in Vietnamese', () => {
    expect(weekday('2026-12-19')).toBe('Thứ 7')
    expect(weekday('2026-12-20')).toBe('Chủ nhật')
  })
})
