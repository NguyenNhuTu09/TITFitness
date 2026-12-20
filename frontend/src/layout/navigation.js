import { CalendarDays, ChartLine, Dumbbell, LayoutDashboard, Newspaper, UserRound, UtensilsCrossed } from 'lucide-react'

/**
 * Main navigation. `mobile` items make the bottom tab bar (five at most); the rest are in the account menu there.
 * Paths point at the current pages until each one is redesigned.
 */
export const navigation = (user) => [
  { to: '/app/home', label: 'Dashboard', icon: LayoutDashboard, mobile: true },
  { to: '/app/feed', label: 'Bảng tin', icon: Newspaper, mobile: false },
  { to: '/app/plans', label: 'Kế hoạch', icon: CalendarDays, mobile: true },
  { to: '/app/menu', label: 'Món ăn', icon: UtensilsCrossed, mobile: true },
  { to: '/app/exercises', label: 'Bài tập', icon: Dumbbell, mobile: true },
  { to: '/app/discover', label: 'Tiến độ', icon: ChartLine, mobile: false },
  { to: `/app/user/${user.id}`, label: 'Hồ sơ', icon: UserRound, mobile: true },
]
