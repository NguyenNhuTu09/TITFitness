import { cn } from './cn'

/** White (or dark) surface with large radius and a soft shadow. `interactive` adds hover and focus styles. */
export const Card = ({ as: Component = 'div', interactive = false, className, ...props }) => (
  <Component
    {...props}
    className={cn(
      'rounded-card border border-line bg-surface shadow-card',
      interactive && 'cursor-pointer transition hover:-translate-y-0.5 hover:border-accent-strong/40',
      className,
    )}
  />
)

export const CardHeader = ({ title, description, action, className }) => (
  <div className={cn('flex items-start justify-between gap-3 p-5 pb-0', className)}>
    <div className='min-w-0'>
      <h2 className='text-base font-semibold text-ink'>{title}</h2>
      {description && <p className='mt-0.5 text-sm text-muted'>{description}</p>}
    </div>
    {action}
  </div>
)

export const CardBody = ({ className, ...props }) => <div {...props} className={cn('p-5', className)} />
