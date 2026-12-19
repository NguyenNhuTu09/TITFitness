import { AlertTriangle } from 'lucide-react'
import { Button } from './Button'
import { cn } from './cn'

/** Shown when a list or page has nothing yet; `action` invites the next step. */
export const EmptyState = ({ icon: Icon, title, description, action, className }) => (
  <div className={cn('flex flex-col items-center gap-3 rounded-card border border-dashed border-line px-6 py-12 text-center', className)}>
    {Icon && (
      <div className='grid size-12 place-items-center rounded-full bg-surface-2 text-muted'>
        <Icon className='size-6' aria-hidden />
      </div>
    )}
    <div>
      <p className='font-semibold text-ink'>{title}</p>
      {description && <p className='mt-1 max-w-sm text-sm text-muted'>{description}</p>}
    </div>
    {action}
  </div>
)

/** Shown when loading failed, with a retry button. */
export const ErrorState = ({ title = 'Không tải được dữ liệu', error, onRetry, className }) => (
  <div role='alert' className={cn('flex flex-col items-center gap-3 rounded-card border border-danger/30 bg-danger-soft px-6 py-10 text-center', className)}>
    <AlertTriangle className='size-6 text-danger' aria-hidden />
    <div>
      <p className='font-semibold text-ink'>{title}</p>
      {error && <p className='mt-1 text-sm text-muted'>{error}</p>}
    </div>
    {onRetry && <Button variant='secondary' size='sm' onClick={onRetry}>Thử lại</Button>}
  </div>
)
