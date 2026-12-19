import { useEffect, useId, useRef } from 'react'
import { X } from 'lucide-react'
import { Button } from './Button'
import { cn } from './cn'

/**
 * Dialog built on the native <dialog>: the browser traps focus, closes on Escape and restores focus.
 * Controlled with `open` / `onClose`; clicking the backdrop also closes it.
 * `variant='sheet'` slides up from the bottom edge (for details on phones).
 */
export const Modal = ({ open, onClose, title, description, footer, variant = 'dialog', className, children }) => {
  const ref = useRef(null)
  const id = useId()

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      aria-labelledby={`${id}-title`}
      aria-describedby={description ? `${id}-desc` : undefined}
      onClose={onClose}
      onClick={(event) => { if (event.target === ref.current) onClose() }}
      className={cn(
        'border border-line bg-surface p-0 text-ink shadow-card backdrop:bg-black/40 backdrop:backdrop-blur-sm',
        variant === 'sheet'
          ? 'mx-auto mt-auto mb-0 max-h-[88dvh] w-full max-w-2xl rounded-t-card rounded-b-none'
          : 'm-auto w-[calc(100%-2rem)] max-w-lg rounded-card',
        className,
      )}
    >
      {open && (
        <div className='flex flex-col gap-4 p-6'>
          <div className='flex items-start justify-between gap-4'>
            <div>
              <h2 id={`${id}-title`} className='text-lg font-semibold'>{title}</h2>
              {description && <p id={`${id}-desc`} className='mt-1 text-sm text-muted'>{description}</p>}
            </div>
            <Button variant='ghost' size='icon' aria-label='Đóng' onClick={onClose} className='-mt-2 -mr-2'>
              <X className='size-5' aria-hidden />
            </Button>
          </div>
          {children}
          {footer && <div className='flex justify-end gap-2'>{footer}</div>}
        </div>
      )}
    </dialog>
  )
}
