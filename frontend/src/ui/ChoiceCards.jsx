import { useId } from 'react'
import { cn } from './cn'

/**
 * Pick one option from a few, shown as cards: native radio inputs, so arrow keys and forms work as usual.
 * options = [{ value, label, description?, icon? }]
 */
export const ChoiceCards = ({ name, label, options, value, onChange, columns = 1, className }) => {
  const id = useId()
  return (
    <fieldset className={cn('m-0 min-w-0 border-0 p-0', className)}>
      {label && <legend className='mb-2 p-0 text-sm font-medium text-ink'>{label}</legend>}
      <div className={cn('grid gap-2', columns === 3 ? 'sm:grid-cols-3' : columns === 2 ? 'sm:grid-cols-2' : '')}>
        {options.map((option) => {
          const Icon = option.icon
          const checked = value === option.value
          return (
            <label key={option.value} htmlFor={`${id}-${option.value}`}
              className={cn(
                'flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition-colors',
                'has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent/60',
                checked ? 'border-accent-strong bg-accent/15' : 'border-line bg-surface hover:bg-surface-2',
              )}>
              <input type='radio' id={`${id}-${option.value}`} name={name} value={option.value} checked={checked}
                onChange={() => onChange(option.value)} className='sr-only' />
              {Icon && (
                <span className={cn('grid size-9 shrink-0 place-items-center rounded-lg', checked ? 'bg-accent text-accent-ink' : 'bg-surface-2 text-muted')}>
                  <Icon className='size-5' aria-hidden />
                </span>
              )}
              <span className='min-w-0'>
                <span className='block text-sm font-semibold text-ink'>{option.label}</span>
                {option.description && <span className='mt-0.5 block text-sm text-muted'>{option.description}</span>}
              </span>
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}
