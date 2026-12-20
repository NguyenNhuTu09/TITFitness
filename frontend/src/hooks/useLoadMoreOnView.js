import { useEffect, useRef } from 'react'

/**
 * For an infinite query: returns a ref for an element at the end of the list; when it scrolls into view the next
 * page loads. Keep a "Xem thêm" button in that element as the fallback (and for keyboard users).
 */
export const useLoadMoreOnView = ({ hasNextPage, isFetchingNextPage, fetchNextPage }) => {
  const ref = useRef(null)
  useEffect(() => {
    const node = ref.current
    if (!node || !hasNextPage || typeof IntersectionObserver === 'undefined') return undefined
    const observer = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting && !isFetchingNextPage) fetchNextPage()
    }, { rootMargin: '200px' })
    observer.observe(node)
    return () => observer.disconnect()
  }, [hasNextPage, isFetchingNextPage, fetchNextPage])
  return ref
}
