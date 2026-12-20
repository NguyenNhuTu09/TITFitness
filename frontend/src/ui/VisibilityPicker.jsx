import { useId } from 'react'
import { cn } from './cn'
import { VISIBILITY } from './visibility'


/** Segmented control for a Visibility: native radios, so arrow keys work. */
export const VisibilityPicker = ({ label = 'Ai được xem', value, onChange, name, className }) => {
  const id = useId()
  return (
    <fieldset className={cn('m-0 min-w-0 border-0 p-0', className)}>
      {label && <legend className='mb-2 p-0 text-sm font-medium text-ink'>{label}</legend>}
      <div className='inline-flex flex-wrap gap-1 rounded-xl bg-surface-2 p-1'>
        {Object.entries(VISIBILITY).map(([key, { label: text, hint, icon: Icon }]) => (
          <label key={key} htmlFor={`${id}-${key}`} title={hint}
            className={cn(
              'flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-sm font-medium transition-colors',
              'has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent/60',
              value === key ? 'bg-surface text-ink shadow-card' : 'text-muted hover:text-ink',
            )}>
            <input type='radio' id={`${id}-${key}`} name={name ?? id} value={key} checked={value === key}
              onChange={() => onChange(key)} className='sr-only' />
            <Icon className='size-4' aria-hidden />
            {text}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
