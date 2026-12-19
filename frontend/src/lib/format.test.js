import { describe, expect, it } from 'vitest'
import { formatNumber, formatSigned } from './format'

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
