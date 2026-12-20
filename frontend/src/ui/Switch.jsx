import { useId } from 'react'
import { cn } from './cn'

/** On/off setting with a label and an optional explanation; a native checkbox with role="switch". */
export const Switch = ({ label, description, checked, onChange, disabled, className }) => {
  const id = useId()
  return (
    <label htmlFor={id} className={cn('flex cursor-pointer items-start justify-between gap-4 py-3', disabled && 'cursor-not-allowed opacity-60', className)}>
      <span className='min-w-0'>
        <span className='block text-sm font-medium text-ink'>{label}</span>
        {description && <span id={`${id}-desc`} className='mt-0.5 block text-sm text-muted'>{description}</span>}
      </span>
      <input id={id} type='checkbox' role='switch' checked={checked} disabled={disabled}
        aria-describedby={description ? `${id}-desc` : undefined}
        onChange={(event) => onChange(event.target.checked)} className='peer sr-only' />
      <span aria-hidden className={cn(
        'relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-accent/60',
        checked ? 'bg-accent' : 'bg-line',
      )}>
        <span className={cn('absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow transition-transform', checked && 'translate-x-5')} />
      </span>
    </label>
  )
}
