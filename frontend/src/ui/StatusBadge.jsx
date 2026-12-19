import { cn } from './cn'

const TONES = {
  success: 'bg-success-soft text-success',
  warning: 'bg-warning-soft text-warning',
  danger: 'bg-danger-soft text-danger',
  neutral: 'bg-surface-2 text-muted',
  accent: 'bg-accent text-accent-ink',
}

/** Status is always color plus a short label, never color alone. */
export const StatusBadge = ({ tone = 'neutral', icon: Icon, className, children }) => (
  <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold', TONES[tone], className)}>
    {Icon && <Icon className='size-3.5' aria-hidden />}
    {children}
  </span>
)
