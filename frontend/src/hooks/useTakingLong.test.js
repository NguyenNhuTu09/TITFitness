import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useTakingLong } from './useTakingLong'

describe('useTakingLong', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('turns true after the delay and resets when the work stops', () => {
    const { result, rerender } = renderHook(({ active }) => useTakingLong(active, 5000), { initialProps: { active: true } })
    expect(result.current).toBe(false)
    act(() => vi.advanceTimersByTime(5000))
    expect(result.current).toBe(true)
    rerender({ active: false })
    expect(result.current).toBe(false)
  })

  it('stays false when the work ends in time', () => {
    const { result, rerender } = renderHook(({ active }) => useTakingLong(active, 5000), { initialProps: { active: true } })
    act(() => vi.advanceTimersByTime(3000))
    rerender({ active: false })
    act(() => vi.advanceTimersByTime(5000))
    expect(result.current).toBe(false)
  })
})
