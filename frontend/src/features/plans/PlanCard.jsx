import { Link, useNavigate } from 'react-router-dom'
import { CalendarDays } from 'lucide-react'
import { Card, Progress, StatusBadge } from '../../ui'
import { dateRange, daysBetween, planPhase, todayIso } from '../../lib/dates'
import { planBadge } from './planLabels'
import { VisibilityTag } from '../social/SharedPlanCard'
import { PlanActions } from './PlanActions'

export const PlanCard = ({ plan }) => {
  const navigate = useNavigate()
  const badge = planBadge(plan)
  const length = daysBetween(plan.dayStart, plan.dayEnd)
  const today = todayIso()
  const dayNumber = planPhase(plan, today) === 'current' ? daysBetween(plan.dayStart, today) : null

  return (
    <Card className='relative flex flex-col gap-4 p-5 transition hover:border-accent-strong/40 focus-within:border-accent-strong/40'>
      <div className='flex items-start justify-between gap-3'>
        <div className='flex flex-wrap items-center gap-2'>
          <StatusBadge tone={badge.tone} icon={badge.icon}>{badge.label}</StatusBadge>
          {plan.visibility && <VisibilityTag visibility={plan.visibility} />}
        </div>
        {/* Above the card-wide link so its own clicks don't open the plan. */}
        <PlanActions plan={plan} className='relative z-10 -mt-2 -mr-2' onDuplicated={(copy) => navigate(`/app/plans/${copy.id}`)} />
      </div>
      <div className='min-w-0'>
        <h2 className='truncate text-lg font-semibold text-ink'>
          <Link to={`/app/plans/${plan.id}`} className='text-ink no-underline after:absolute after:inset-0 after:rounded-card focus:outline-none focus-visible:after:ring-2 focus-visible:after:ring-accent'>
            {plan.planName}
          </Link>
        </h2>
        <p className='mt-1 flex items-center gap-1.5 text-sm text-muted'>
          <CalendarDays className='size-4' aria-hidden />
          {dateRange(plan.dayStart, plan.dayEnd)} · {length} ngày
          {dayNumber && <span className='font-medium text-ink'>· Ngày {dayNumber}</span>}
        </p>
        {plan.descPlan && <p className='mt-2 line-clamp-2 text-sm text-muted'>{plan.descPlan}</p>}
      </div>
      <div className='mt-auto flex flex-col gap-2'>
        <div className='flex items-baseline justify-between text-sm'>
          <span className='text-muted'>
            {plan.itemCount ? `${plan.doneCount}/${plan.itemCount} mục đã xong` : 'Chưa có món ăn hay bài tập'}
          </span>
          <span className='font-semibold tabular-nums text-ink'>{plan.progress}%</span>
        </div>
        <Progress value={plan.progress} label={`Tiến độ ${plan.planName}`} tone={plan.status === 'COMPLETED' ? 'success' : 'accent'} />
      </div>
    </Card>
  )
}
