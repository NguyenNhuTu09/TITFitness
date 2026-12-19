import { Link } from 'react-router-dom'
import { cn } from '../ui'

/**
 * The TITFitness mark: a "T" (for Từ, the author) drawn as a dumbbell, with a terminal cursor for IT,
 * on the lime accent. Same drawing as public/favicon.svg.
 */
export const LogoMark = ({ className }) => (
  <svg viewBox='0 0 32 32' aria-hidden className={cn('size-8 shrink-0', className)}>
    <rect width='32' height='32' rx='9' fill='var(--color-accent)' />
    <g fill='var(--color-accent-ink)'>
      <rect x='5' y='6' width='3.5' height='10' rx='1.5' />
      <rect x='23.5' y='6' width='3.5' height='10' rx='1.5' />
      <rect x='7' y='9.5' width='18' height='3' rx='1.2' />
      <rect x='14.25' y='11' width='3.5' height='15' rx='1.6' />
      <rect x='20.5' y='23' width='6' height='3' rx='1.2' className='motion-safe:animate-[tf-blink_1.2s_steps(1)_3]' />
    </g>
  </svg>
)

/** The mark and the name, linking home. `compact` shows the mark alone (collapsed sidebar). */
export const Logo = ({ to = '/app/home', compact = false, className }) => (
  <Link to={to} aria-label='TITFitness, trang chủ' className={cn('flex items-center gap-2.5 text-inherit no-underline', className)}>
    <LogoMark />
    {!compact && (
      <span className='text-lg leading-none font-bold tracking-tight'>
        T<span className='text-accent-strong'>IT</span>Fitness
      </span>
    )}
  </Link>
)
