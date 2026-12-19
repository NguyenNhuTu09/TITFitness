import { useCallback, useState } from 'react'
import { CheckCircle2, AlertTriangle, X } from 'lucide-react'
import { ToastContext } from './toastContext'
import { cn } from './cn'

const DURATION = 4000

/** Short confirmations at the bottom of the screen, read out by screen readers (aria-live). */
export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([])

  const dismiss = useCallback((id) => setToasts((all) => all.filter((t) => t.id !== id)), [])
  const toast = useCallback((text, { tone = 'success' } = {}) => {
    const id = crypto.randomUUID()
    setToasts((all) => [...all.slice(-2), { id, text, tone }])
    setTimeout(() => dismiss(id), DURATION)
  }, [dismiss])

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div aria-live='polite' role='status'
        className='pointer-events-none fixed inset-x-0 bottom-20 z-[60] flex flex-col items-center gap-2 px-4 lg:bottom-6'>
        {toasts.map(({ id, text, tone }) => {
          const Icon = tone === 'danger' ? AlertTriangle : CheckCircle2
          return (
            <div key={id} className='pointer-events-auto flex max-w-md items-center gap-3 rounded-xl bg-ink px-4 py-3 text-sm text-surface shadow-card'>
              <Icon className={cn('size-4 shrink-0', tone === 'danger' ? 'text-danger' : 'text-accent')} aria-hidden />
              <span className='flex-1'>{text}</span>
              <button type='button' onClick={() => dismiss(id)} aria-label='Đóng thông báo' className='text-surface/70 hover:text-surface'>
                <X className='size-4' aria-hidden />
              </button>
            </div>
          )
        })}
      </div>
    </ToastContext.Provider>
  )
}
