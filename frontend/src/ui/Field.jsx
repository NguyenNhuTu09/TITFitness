import { useId } from 'react'
import { cn } from './cn'

const control =
  'w-full rounded-xl border border-line bg-surface text-sm text-ink placeholder:text-muted ' +
  'transition-colors focus:border-accent-strong focus:outline-none focus:ring-2 focus:ring-accent/60 ' +
  'disabled:opacity-60 aria-invalid:border-danger'

/**
 * Label + control + hint or error, wired with ids for screen readers.
 * `children` is a render function receiving the control props: <Field label='Tên'>{(p) => <Input {...p} />}</Field>
 */
export const Field = ({ label, hint, error, className, children }) => {
  const id = useId()
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      {label && <label htmlFor={id} className='text-sm font-medium text-ink'>{label}</label>}
      {children({ id, 'aria-describedby': describedBy, 'aria-invalid': error ? true : undefined })}
      {error ? (
        <p id={`${id}-error`} className='text-sm text-danger'>{error}</p>
      ) : (
        hint && <p id={`${id}-hint`} className='text-sm text-muted'>{hint}</p>
      )}
    </div>
  )
}

/** A text input. `icon` shows an icon at the start; `end` puts a small button or label at the end. */
export const Input = ({ className, icon: Icon, end, ...props }) =>
  Icon || end ? (
    <div className={cn('relative', className)}>
      {Icon && <Icon className='pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted' aria-hidden />}
      <input {...props} className={cn(control, 'h-10', Icon ? 'pl-9' : 'pl-3', end ? 'pr-11' : 'pr-3')} />
      {end && <div className='absolute top-1/2 right-1 -translate-y-1/2'>{end}</div>}
    </div>
  ) : (
    <input {...props} className={cn(control, 'h-10 px-3', className)} />
  )

export const Select = ({ className, children, ...props }) => (
  <select {...props} className={cn(control, 'h-10 pr-8 pl-3', className)}>{children}</select>
)

export const Textarea = ({ className, ...props }) => (
  <textarea {...props} className={cn(control, 'min-h-24 px-3 py-2', className)} />
)
