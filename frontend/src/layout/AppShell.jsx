import { useMemo, useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { CalendarPlus, ChevronsUpDown, Dumbbell, Lock, LogOut, Monitor, Moon, Plus, Sun, UserRound, UtensilsCrossed } from 'lucide-react'

import { useAuth } from '../Context/useAuth'
import { useTheme } from '../theme/useTheme'
import { Avatar, Button, Menu, cn } from '../ui'
import { Logo } from './Logo'
import { navigation } from './navigation'
import { ShellContext } from './shellContext'
import { NotificationBell } from '../features/notifications/NotificationBell'
import { RealtimeProvider } from '../realtime/RealtimeProvider'

const THEMES = [
  { value: 'light', label: 'Sáng', icon: Sun },
  { value: 'dark', label: 'Tối', icon: Moon },
  { value: 'system', label: 'Tự động', icon: Monitor },
]

const createItems = [
  { as: Link, to: '/app/plans?new=1', label: 'Kế hoạch mới', icon: CalendarPlus },
  { as: Link, to: '/app/menu/new', label: 'Món ăn mới', icon: UtensilsCrossed },
  { as: Link, to: '/app/exercises/new', label: 'Bài tập mới', icon: Dumbbell },
]

const ThemeSwitch = () => {
  const { theme, setTheme } = useTheme()
  return (
    <div role='radiogroup' aria-label='Giao diện' className='grid grid-cols-3 gap-1 rounded-xl bg-surface-2 p-1'>
      {THEMES.map(({ value, label, icon: Icon }) => (
        <button key={value} type='button' role='radio' aria-checked={theme === value} onClick={() => setTheme(value)}
          title={label}
          className={cn(
            'flex h-8 items-center justify-center gap-1 rounded-lg text-xs font-medium transition-colors',
            theme === value ? 'bg-surface text-ink shadow-card' : 'text-muted hover:text-ink',
          )}>
          <Icon className='size-3.5 shrink-0' aria-hidden />
          <span className='whitespace-nowrap'>{label}</span>
        </button>
      ))}
    </div>
  )
}

/**
 * Layout of every signed-in page: labelled sidebar on large screens, top bar and bottom tab bar on phones,
 * the page in the middle, and an optional right panel that pages fill with <Aside>.
 */
const AppShell = () => {
  const { user, logout } = useAuth()
  const { theme, setTheme } = useTheme()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [asideNode, setAsideNode] = useState(null)
  const shell = useMemo(() => ({ asideNode }), [asideNode])
  const items = navigation(user)

  const handleLogout = async () => {
    await logout()
    queryClient.clear() // the next user must not see this user's cached data
    navigate('/login', { replace: true })
  }

  const nextTheme = THEMES[(THEMES.findIndex((t) => t.value === theme) + 1) % THEMES.length]
  const accountItems = [
    { as: Link, to: `/app/user/${user.id}`, label: 'Hồ sơ của tôi', icon: UserRound },
    { as: Link, to: '/app/settings/privacy', label: 'Quyền riêng tư', icon: Lock },
    ...items.filter((item) => !item.mobile).map(({ to, label, icon }) => ({ as: Link, to, label, icon })),
    { label: `Giao diện: ${nextTheme.label}`, icon: nextTheme.icon, onSelect: () => setTheme(nextTheme.value) },
    { label: 'Đăng xuất', icon: LogOut, onSelect: handleLogout, danger: true },
  ]

  return (
    <RealtimeProvider>
    <ShellContext.Provider value={shell}>
      <a href='#main' className='sr-only z-50 rounded-lg bg-accent px-3 py-2 text-accent-ink focus:not-sr-only focus:fixed focus:top-3 focus:left-3'>
        Bỏ qua tới nội dung
      </a>
      <div className='min-h-dvh bg-bg text-ink lg:grid lg:grid-cols-[4.5rem_minmax(0,1fr)] xl:grid-cols-[14rem_minmax(0,1fr)]'>
        {/* Sidebar: an icon rail on mid-size screens, labelled from xl up. */}
        <aside className='sticky top-0 hidden h-dvh flex-col items-center gap-5 border-r border-line bg-surface px-3 py-5 lg:flex xl:items-stretch xl:px-4'>
          <Logo compact className='xl:hidden' />
          <Logo className='hidden px-1 xl:flex' />
          <Menu label='Tạo mới' items={createItems}
            trigger={(props) => (
              <Button {...props} size='icon' title='Tạo mới' className='xl:w-full xl:gap-2 xl:px-4'>
                <Plus className='size-4' aria-hidden /><span className='sr-only xl:not-sr-only'>Tạo mới</span>
              </Button>
            )} />
          <nav aria-label='Điều hướng chính' className='flex flex-col gap-1'>
            <p className='mb-1 hidden px-3 text-[11px] font-semibold tracking-wider text-muted uppercase xl:block'>Menu</p>
            {items.map(({ to, label, icon: Icon }) => (
              <NavLink key={to} to={to} title={label}
                className={({ isActive }) => cn(
                  'flex size-10 items-center justify-center rounded-xl text-sm font-medium no-underline transition-colors',
                  'xl:h-10 xl:w-full xl:justify-start xl:gap-3 xl:px-3',
                  isActive ? 'bg-accent text-accent-ink shadow-card' : 'text-muted hover:bg-surface-2 hover:text-ink',
                )}>
                <Icon className='size-5 shrink-0' aria-hidden />
                <span className='sr-only xl:not-sr-only'>{label}</span>
              </NavLink>
            ))}
            <NotificationBell />
          </nav>
          <div className='mt-auto flex flex-col items-center gap-3 xl:items-stretch'>
            <div className='hidden xl:block'><ThemeSwitch /></div>
            <Button variant='ghost' size='icon' className='xl:hidden' title={`Giao diện: ${nextTheme.label}`}
              aria-label={`Đổi giao diện sang ${nextTheme.label}`} onClick={() => setTheme(nextTheme.value)}>
              <nextTheme.icon className='size-5' aria-hidden />
            </Button>
            <Menu label='Tài khoản' side='top' items={[accountItems[0], accountItems.at(-1)]}
              trigger={(props) => (
                <button {...props} type='button' title={user.lastFirstName ?? user.userName}
                  className='flex items-center gap-3 rounded-xl p-1.5 text-left transition-colors hover:bg-surface-2 xl:w-full xl:border xl:border-line xl:p-2'>
                  <Avatar src={user.avatar} name={user.lastFirstName ?? user.userName} size='sm' />
                  <span className='hidden min-w-0 flex-1 xl:block'>
                    <span className='block truncate text-sm font-semibold text-ink'>{user.lastFirstName ?? user.userName}</span>
                    <span className='block truncate text-xs text-muted'>{user.email}</span>
                  </span>
                  <ChevronsUpDown className='hidden size-4 text-muted xl:block' aria-hidden />
                </button>
              )} />
          </div>
        </aside>

        <div className='flex min-w-0 flex-col'>
          {/* Top bar (phones and tablets) */}
          <header className='sticky top-0 z-40 flex h-14 items-center justify-between gap-2 border-b border-line bg-surface/90 px-4 backdrop-blur lg:hidden'>
            <Logo />
            <div className='flex items-center gap-1'>
              <NotificationBell variant='icon' />
              <Menu label='Tạo mới' align='end' items={createItems}
                trigger={(props) => (
                  <Button {...props} size='icon' aria-label='Tạo mới'><Plus className='size-5' aria-hidden /></Button>
                )} />
              <Menu label='Tài khoản' align='end' items={accountItems}
                trigger={(props) => (
                  <button {...props} type='button' aria-label='Tài khoản' className='rounded-full p-1'>
                    <Avatar src={user.avatar} name={user.lastFirstName ?? user.userName} size='sm' />
                  </button>
                )} />
            </div>
          </header>

          {/* The right column exists only while a page renders something into it. */}
          <div className='flex-1 xl:grid xl:grid-cols-1 xl:has-[>[data-aside]:not(:empty)]:grid-cols-[minmax(0,1fr)_20rem]'>
            <main id='main' tabIndex={-1} className='min-w-0 pb-20 focus:outline-none lg:pb-0 [&:has(+[data-aside]:not(:empty))]:pb-0'>
              <Outlet />
            </main>
            <div ref={setAsideNode} data-aside
              className='border-line px-4 pb-24 empty:hidden xl:sticky xl:top-0 xl:h-dvh xl:overflow-y-auto xl:border-l xl:bg-surface xl:px-5 xl:py-6 lg:pb-6' />
          </div>
        </div>

        {/* Bottom tab bar (phones and tablets) */}
        <nav aria-label='Điều hướng chính'
          className='fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden'>
          {items.filter((item) => item.mobile).map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to}
              className={({ isActive }) => cn(
                'flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium no-underline',
                isActive ? 'text-ink' : 'text-muted',
              )}>
              {({ isActive }) => (
                <>
                  <span className={cn('grid h-7 w-12 place-items-center rounded-full transition-colors', isActive && 'bg-accent text-accent-ink')}>
                    <Icon className='size-5' aria-hidden />
                  </span>
                  {label}
                </>
              )}
            </NavLink>
          ))}
        </nav>
      </div>
    </ShellContext.Provider>
    </RealtimeProvider>
  )
}

export default AppShell
