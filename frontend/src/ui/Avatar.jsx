import { useState } from 'react'
import { cn } from './cn'

/** Round photo with the person's initials as fallback when there is no image or it fails to load. */
export const Avatar = ({ src, name = '', size = 'md', className }) => {
  const [failed, setFailed] = useState(false)
  const sizes = { sm: 'size-8 text-xs', md: 'size-10 text-sm', lg: 'size-16 text-lg', xl: 'size-20 text-2xl' }
  const initials = name.trim().split(/\s+/).slice(-2).map((part) => part[0]?.toUpperCase()).join('')
  return src && !failed ? (
    <img src={src} alt='' onError={() => setFailed(true)}
      className={cn('shrink-0 rounded-full object-cover', sizes[size], className)} />
  ) : (
    <span aria-hidden className={cn('grid shrink-0 place-items-center rounded-full bg-surface-2 font-semibold text-muted', sizes[size], className)}>
      {initials || '?'}
    </span>
  )
}
