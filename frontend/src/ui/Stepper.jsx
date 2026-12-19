import { cn } from './cn'

/**
 * Progress through a short wizard: one bar per step, filled up to the current one.
 * With `onStep`, steps before the current one are buttons that go back to them.
 */
export const Stepper = ({ steps, step, onStep, className }) => (
  <ol className={cn('grid list-none gap-2 pl-0', className)} style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}
    aria-label='Các bước'>
    {steps.map((label, index) => {
      const content = (
        <>
          <span className={cn('h-1.5 rounded-full', index <= step ? 'bg-accent-strong' : 'bg-surface-2')} />
          <span className={cn('text-left text-xs font-medium', index === step ? 'text-ink' : 'text-muted')}>{index + 1}. {label}</span>
        </>
      )
      return (
        <li key={label} aria-current={index === step ? 'step' : undefined}>
          {onStep && index < step ? (
            <button type='button' onClick={() => onStep(index)} className='flex w-full flex-col gap-1.5 hover:[&>span:last-child]:text-ink'>
              {content}
            </button>
          ) : (
            <div className='flex flex-col gap-1.5'>{content}</div>
          )}
        </li>
      )
    })}
  </ol>
)
