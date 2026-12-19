import { useEffect, useId, useRef, useState } from 'react'
import { cn } from './cn'

/**
 * A small dropdown menu. `trigger` is a render function receiving the button props;
 * `items` = [{ label, icon?, onSelect?, as?, to?, danger? }]. Closes on selection, Escape and outside click,
 * and supports arrow keys between items.
 */
export const Menu = ({ trigger, items, align = 'start', side = 'bottom', label, className }) => {
  const [open, setOpen] = useState(false)
  const id = useId()
  const rootRef = useRef(null)
  const itemRefs = useRef([])

  useEffect(() => {
    if (!open) return undefined
    const onPointer = (event) => { if (!rootRef.current?.contains(event.target)) setOpen(false) }
    document.addEventListener('pointerdown', onPointer)
    itemRefs.current[0]?.focus()
    return () => document.removeEventListener('pointerdown', onPointer)
  }, [open])

  const onKeyDown = (event) => {
    if (event.key === 'Escape') {
      setOpen(false)
      rootRef.current?.querySelector('[aria-haspopup]')?.focus()
      return
    }
    const index = itemRefs.current.indexOf(document.activeElement)
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key]
    if (step) {
      event.preventDefault()
      itemRefs.current[(index + step + items.length) % items.length]?.focus()
    }
  }

  return (
    <div ref={rootRef} className={cn('relative', className)} onKeyDown={onKeyDown}>
      {trigger({
        'aria-haspopup': 'menu',
        'aria-expanded': open,
        'aria-controls': open ? id : undefined,
        onClick: () => setOpen((value) => !value),
      })}
      {open && (
        <div id={id} role='menu' aria-label={label}
          className={cn(
            'absolute z-50 min-w-48 rounded-xl border border-line bg-surface p-1 shadow-card',
            side === 'bottom' ? 'top-full mt-2' : 'bottom-full mb-2',
            align === 'start' ? 'left-0' : 'right-0',
          )}>
          {items.map((item, i) => {
            const { as: Component = 'button', label: text, icon: Icon, onSelect, danger, ...rest } = item
            return (
              <Component key={text} ref={(el) => { itemRefs.current[i] = el }} role='menuitem' tabIndex={-1}
                {...(Component === 'button' ? { type: 'button' } : {})}
                {...rest}
                onClick={() => { setOpen(false); onSelect?.() }}
                className={cn(
                  'flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm no-underline',
                  'hover:bg-surface-2 focus:bg-surface-2 focus:outline-none',
                  danger ? 'text-danger' : 'text-ink',
                )}>
                {Icon && <Icon className='size-4' aria-hidden />}
                {text}
              </Component>
            )
          })}
        </div>
      )}
    </div>
  )
}
