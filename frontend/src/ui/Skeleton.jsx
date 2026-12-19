import { cn } from './cn'

/** Grey placeholder block shown while content loads; size it with classes (h-4 w-32...). */
export const Skeleton = ({ className }) => (
  <div aria-hidden className={cn('animate-pulse rounded-lg bg-surface-2', className)} />
)
