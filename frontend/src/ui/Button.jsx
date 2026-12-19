import { Loader2 } from 'lucide-react'
import { cn } from './cn'

const VARIANTS = {
  primary: 'bg-accent text-accent-ink hover:bg-accent-hover',
  secondary: 'bg-surface text-ink border border-line hover:bg-surface-2',
  ghost: 'text-ink hover:bg-surface-2',
  soft: 'bg-accent/25 text-ink hover:bg-accent/45',
  danger: 'bg-danger text-white hover:opacity-90',
}

const SIZES = {
  sm: 'h-8 px-3 text-sm gap-1.5',
  md: 'h-10 px-4 text-sm gap-2',
  lg: 'h-12 px-5 text-base gap-2',
  icon: 'size-10 justify-center',
  'icon-sm': 'size-8 justify-center',
}

/**
 * The app's button. `variant`: primary (lime, one per screen), secondary, ghost, soft (lime tint, for repeated
 * actions such as a card's add button), danger.
 * `loading` disables it and shows a spinner; an icon-only button needs an aria-label.
 * Pass `as={Link}` (or any component) to render a link that looks like a button.
 */
export const Button = ({
  as: Component = 'button',
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  className,
  children,
  ...props
}) => (
  <Component
    {...(Component === 'button' ? { type: 'button' } : {})}
    {...props}
    disabled={Component === 'button' ? disabled || loading : undefined}
    aria-disabled={Component !== 'button' && (disabled || loading) ? true : undefined}
    aria-busy={loading || undefined}
    className={cn(
      'inline-flex shrink-0 items-center rounded-xl font-medium whitespace-nowrap no-underline transition-colors',
      'disabled:cursor-not-allowed disabled:opacity-50',
      VARIANTS[variant],
      SIZES[size],
      className,
    )}
  >
    {loading && <Loader2 className='size-4 animate-spin' aria-hidden />}
    {children}
  </Component>
)
