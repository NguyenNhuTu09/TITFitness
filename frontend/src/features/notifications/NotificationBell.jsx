import { Link, NavLink } from 'react-router-dom'
import { Bell } from 'lucide-react'
import { useUnreadCount } from '../../api/queries'
import { useRealtime } from '../../realtime/realtimeContext'
import { cn } from '../../ui'

const Badge = ({ count, className }) => (count > 0
  ? (
    <span className={cn('grid h-4.5 min-w-4.5 place-items-center rounded-full bg-danger px-1 text-[10px] leading-none font-semibold text-white tabular-nums', className)}>
      {count > 99 ? '99+' : count}
    </span>
  ) : null)

/**
 * The bell with the number of unread notifications. `variant='nav'` is a sidebar item; 'icon' a top-bar button.
 * Polls every 60 s only while the WebSocket is down.
 */
export const NotificationBell = ({ variant = 'nav' }) => {
  const { enabled, connected } = useRealtime()
  const unread = useUnreadCount({ poll: !connected, enabled })
  if (!enabled) return null
  const count = unread.data ?? 0
  const label = count ? `Thông báo, ${count} chưa đọc` : 'Thông báo'

  if (variant === 'icon') {
    return (
      <Link to='/app/notifications' aria-label={label}
        className='relative grid size-10 place-items-center rounded-xl text-ink no-underline hover:bg-surface-2'>
        <Bell className='size-5' aria-hidden />
        <Badge count={count} className='absolute top-1 right-1' />
      </Link>
    )
  }
  return (
    <NavLink to='/app/notifications' title='Thông báo' aria-label={label}
      className={({ isActive }) => cn(
        'relative flex size-10 items-center justify-center rounded-xl text-sm font-medium no-underline transition-colors',
        'xl:h-10 xl:w-full xl:justify-start xl:gap-3 xl:px-3',
        isActive ? 'bg-accent text-accent-ink shadow-card' : 'text-muted hover:bg-surface-2 hover:text-ink',
      )}>
      <Bell className='size-5 shrink-0' aria-hidden />
      <span className='hidden xl:inline'>Thông báo</span>
      <Badge count={count} className='absolute top-1 right-1 xl:static xl:ml-auto' />
    </NavLink>
  )
}
