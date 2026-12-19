import { useEffect, useState } from 'react'

/** The value, updated only after it stops changing for `delay` ms (for search boxes). */
export const useDebouncedValue = (value, delay = 300) => {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(timer)
  }, [value, delay])
  return debounced
}
