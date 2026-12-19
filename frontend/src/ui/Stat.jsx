import { cn } from './cn'

/** A KPI: small label, big number, optional unit and hint. `highlight` puts it on the lime accent. */
export const Stat = ({ label, value, unit, hint, icon: Icon, highlight = false, className }) => (
  <div className={cn(
    'flex flex-col gap-2 rounded-card border p-5 shadow-card',
    highlight ? 'border-transparent bg-accent text-accent-ink' : 'border-line bg-surface text-ink',
    className,
  )}>
    <div className={cn('flex items-center gap-2 text-sm font-medium', highlight ? 'text-accent-ink/80' : 'text-muted')}>
      {Icon && <Icon className='size-4' aria-hidden />}
      {label}
    </div>
    <p className='text-3xl font-semibold tracking-tight tabular-nums'>
      {value}
      {unit && <span className={cn('ml-1 text-base font-medium', highlight ? 'text-accent-ink/70' : 'text-muted')}>{unit}</span>}
    </p>
    {hint && <p className={cn('text-sm', highlight ? 'text-accent-ink/80' : 'text-muted')}>{hint}</p>}
  </div>
)
