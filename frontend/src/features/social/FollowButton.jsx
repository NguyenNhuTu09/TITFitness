import { useState } from 'react'
import { Check, Clock, UserPlus } from 'lucide-react'
import { errorMessage } from '../../api/client'
import { useFollow } from '../../api/queries'
import { Button, useToast } from '../../ui'

/**
 * Follow / unfollow one person. Shows "Theo dõi", "Theo dõi lại" (they follow you), "Đang theo dõi"
 * (hover: "Bỏ theo dõi") or "Đã gửi yêu cầu" for a private account; the change shows at once.
 */
export const FollowButton = ({ userId, name, followState, followsYou, privateAccount, size = 'md', iconOnly = false, className }) => {
  const toast = useToast()
  const follow = useFollow()
  const [hover, setHover] = useState(false)

  const toggle = () => {
    const on = followState === 'NONE'
    follow.mutate({ userId, follow: on, privateAccount, from: followState }, {
      onSuccess: (result) => {
        if (on && result.followState === 'PENDING') toast(`Đã gửi yêu cầu theo dõi ${name ?? ''}`.trim())
      },
      onError: (error) => toast(errorMessage(error), { tone: 'danger' }),
    })
  }

  if (iconOnly) {
    const Icon = followState === 'NONE' ? UserPlus : followState === 'PENDING' ? Clock : Check
    const label = followState === 'NONE' ? `${followsYou ? 'Theo dõi lại' : 'Theo dõi'} ${name ?? ''}`
      : `${followState === 'PENDING' ? 'Đã gửi yêu cầu' : 'Đang theo dõi'} ${name ?? ''}, bấm để ${followState === 'PENDING' ? 'huỷ' : 'bỏ theo dõi'}`
    return (
      <Button size='icon-sm' variant={followState === 'NONE' ? 'soft' : 'secondary'} onClick={toggle} className={className}
        aria-label={label.trim()} title={label.trim()}>
        <Icon className='size-4' aria-hidden />
      </Button>
    )
  }

  if (followState === 'NONE') {
    return (
      <Button size={size} onClick={toggle} className={className} aria-label={name ? `${followsYou ? 'Theo dõi lại' : 'Theo dõi'} ${name}` : undefined}>
        <UserPlus className='size-4' aria-hidden />
        {followsYou ? 'Theo dõi lại' : 'Theo dõi'}
      </Button>
    )
  }
  const pending = followState === 'PENDING'
  return (
    <Button size={size} variant='secondary' onClick={toggle} className={className}
      onPointerEnter={() => setHover(true)} onPointerLeave={() => setHover(false)}
      aria-label={name ? `${pending ? 'Đã gửi yêu cầu' : 'Đang theo dõi'} ${name}, bấm để ${pending ? 'huỷ' : 'bỏ theo dõi'}` : undefined}>
      {pending ? <Clock className='size-4' aria-hidden /> : <Check className='size-4' aria-hidden />}
      {hover ? (pending ? 'Huỷ yêu cầu' : 'Bỏ theo dõi') : (pending ? 'Đã gửi yêu cầu' : 'Đang theo dõi')}
    </Button>
  )
}
