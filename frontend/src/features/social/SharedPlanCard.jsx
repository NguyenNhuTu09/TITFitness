import { Link } from 'react-router-dom'
import { CalendarDays, Copy, ListChecks } from 'lucide-react'
import { Avatar, Card, VISIBILITY } from '../../ui'
import { dateRange, daysBetween } from '../../lib/dates'

/** Who sees it, as a small label with its icon. */
export const VisibilityTag = ({ visibility, className }) => {
  const info = VISIBILITY[visibility]
  if (!info) return null
  const Icon = info.icon
  return (
    <span title={info.hint} className={`inline-flex items-center gap-1 text-xs text-muted ${className ?? ''}`}>
      <Icon className='size-3.5' aria-hidden />{info.label}
    </span>
  )
}

/**
 * A plan someone shares (on a profile, in the feed or in Khám phá): length, number of items, how many people
 * used it. `showOwner` adds the author's name and photo.
 */
export const SharedPlanCard = ({ plan, showOwner = false }) => {
  const length = daysBetween(plan.dayStart, plan.dayEnd)
  const ownerName = plan.owner?.lastFirstName ?? plan.owner?.userName
  return (
    <Card className='relative flex flex-col gap-3 p-4 transition hover:border-accent-strong/40 focus-within:border-accent-strong/40'>
      {showOwner && plan.owner && (
        <span className='flex items-center gap-2 text-sm text-muted'>
          <Avatar src={plan.owner.avatar} name={ownerName} size='sm' />{ownerName}
        </span>
      )}
      <div className='min-w-0'>
        <h3 className='truncate text-base font-semibold text-ink'>
          <Link to={`/app/plans/${plan.id}`} className='text-ink no-underline after:absolute after:inset-0 after:rounded-card focus:outline-none focus-visible:after:ring-2 focus-visible:after:ring-accent'>
            {plan.planName}
          </Link>
        </h3>
        <p className='mt-1 flex items-center gap-1.5 text-sm text-muted'>
          <CalendarDays className='size-4' aria-hidden />{length} ngày · {dateRange(plan.dayStart, plan.dayEnd)}
        </p>
        {plan.descPlan && <p className='mt-1.5 line-clamp-2 text-sm text-muted'>{plan.descPlan}</p>}
      </div>
      <div className='mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted'>
        <span className='inline-flex items-center gap-1'><ListChecks className='size-3.5' aria-hidden />{plan.itemCount} mục</span>
        <span className='inline-flex items-center gap-1'><Copy className='size-3.5' aria-hidden />{plan.copyCount} lượt dùng</span>
        {plan.mine && <VisibilityTag visibility={plan.visibility} />}
      </div>
    </Card>
  )
}
