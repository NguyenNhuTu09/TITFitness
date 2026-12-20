import { describe, expect, it } from 'vitest'
import { formatNumber, formatSigned, timeAgo } from './format'

describe('format', () => {
  it('uses the Vietnamese thousands separator and a dash for no value', () => {
    expect(formatNumber(1240)).toBe('1.240')
    expect(formatNumber(null)).toBe('—')
    expect(formatNumber(72.46, 1)).toBe('72,5')
  })

  it('signs changes with a real minus sign', () => {
    expect(formatSigned(0.4)).toBe('+0,4')
    expect(formatSigned(-1.2)).toBe('−1,2')
    expect(formatSigned(0)).toBe('0')
  })
})

describe('timeAgo', () => {
  const now = Date.parse('2026-12-20T12:00:00Z')
  it('says how long ago', () => {
    expect(timeAgo('2026-12-20T11:59:50Z', now)).toBe('Vừa xong')
    expect(timeAgo('2026-12-20T11:55:00Z', now)).toBe('5 phút trước')
    expect(timeAgo('2026-12-20T09:00:00Z', now)).toBe('3 giờ trước')
    expect(timeAgo('2026-12-18T12:00:00Z', now)).toBe('2 ngày trước')
    expect(timeAgo('2026-11-29T12:00:00Z', now)).toBe('3 tuần trước')
  })
})
