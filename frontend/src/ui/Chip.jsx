import { cn } from './cn'

/**
 * A filter chip. With `onClick` it is a toggle button (aria-pressed follows `selected`);
 * `count` shows how many results the filter gives.
 */
export const Chip = ({ selected = false, count, onClick, className, children, ...props }) => {
  const Component = onClick ? 'button' : 'span'
  return (
    <Component
      {...props}
      {...(onClick ? { type: 'button', onClick, 'aria-pressed': selected } : {})}
      className={cn(
        'inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-sm font-medium whitespace-nowrap transition-colors',
        selected
          ? 'border-ink bg-ink text-surface'
          : 'border-line bg-surface text-ink',
        onClick && !selected && 'hover:bg-surface-2',
        className,
      )}
    >
      {children}
      {count != null && (
        <span className={cn('text-xs tabular-nums', selected ? 'text-surface/70' : 'text-muted')}>{count}</span>
      )}
    </Component>
  )
}
