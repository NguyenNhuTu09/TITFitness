import { cn } from './cn'

/** A thin progress bar; `value` is 0–100. Give it a `label` (read by screen readers) unless the number is shown beside it. */
export const Progress = ({ value, label, tone = 'accent', className }) => {
  const clamped = Math.max(0, Math.min(100, Math.round(value || 0)))
  return (
    <div role='progressbar' aria-valuemin={0} aria-valuemax={100} aria-valuenow={clamped} aria-label={label}
      className={cn('h-1.5 w-full overflow-hidden rounded-full bg-surface-2', className)}>
      <div className={cn('h-full rounded-full transition-[width] duration-300',
        tone === 'success' ? 'bg-success' : tone === 'warning' ? 'bg-warning' : 'bg-accent-strong')}
        style={{ width: `${clamped}%` }} />
    </div>
  )
}
