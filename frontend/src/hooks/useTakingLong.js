import { useEffect, useState } from 'react'

/** True once `active` has stayed true for `ms`, e.g. to explain a slow first request. */
export const useTakingLong = (active, ms = 5000) => {
  const [long, setLong] = useState(false)
  useEffect(() => {
    if (!active) return undefined
    const timer = setTimeout(() => setLong(true), ms)
    return () => {
      clearTimeout(timer)
      setLong(false)
    }
  }, [active, ms])
  return long
}
