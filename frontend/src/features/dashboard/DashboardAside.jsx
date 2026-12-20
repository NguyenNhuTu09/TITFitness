import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarDays, Plus, Scale } from 'lucide-react'
import { errorMessage } from '../../api/client'
import { useLogWeight, useMyPlans } from '../../api/queries'
import { daysBetween, planPhase, todayIso } from '../../lib/dates'
import { formatNumber, formatSigned } from '../../lib/format'
import { GOAL_LABEL } from '../onboarding/bodyOptions'
import { Button, Card, Input, Progress, Skeleton, useToast } from '../../ui'
import { SuggestionsCard } from '../social/SuggestionsCard'


/** The plan running today (or the next one), with its progress. */
const CurrentPlan = () => {
  const plans = useMyPlans()
  if (plans.isPending) return <Skeleton className='h-36 rounded-card' />
  const active = (plans.data ?? []).filter((plan) => plan.status === 'IN_PROGRESS')
  const plan = active.find((p) => planPhase(p) === 'current')
    ?? active.filter((p) => planPhase(p) === 'upcoming').sort((a, b) => a.dayStart.localeCompare(b.dayStart))[0]

  if (!plan) {
    return (
      <Card className='flex flex-col items-start gap-3 p-5'>
        <p className='text-sm font-semibold text-ink'>Chưa có kế hoạch nào đang chạy</p>
        <p className='text-sm text-muted'>Lên thực đơn và lịch tập cho tuần này để theo dõi calo mỗi ngày.</p>
        <Button as={Link} to='/app/plans?new=1' size='sm'><Plus className='size-4' aria-hidden />Tạo kế hoạch</Button>
      </Card>
    )
  }
  const length = daysBetween(plan.dayStart, plan.dayEnd)
  const current = planPhase(plan) === 'current'
  return (
    <Card className='flex flex-col gap-3 p-5'>
      <p className='flex items-center gap-1.5 text-xs font-medium text-muted'>
        <CalendarDays className='size-4' aria-hidden />{current ? 'Kế hoạch đang chạy' : 'Sắp bắt đầu'}
      </p>
      <div>
        <Link to={`/app/plans/${plan.id}`} className='font-semibold text-ink no-underline hover:underline'>{plan.planName}</Link>
        <p className='mt-0.5 text-sm text-muted'>
          {current ? `Ngày ${daysBetween(plan.dayStart, todayIso())}/${length}` : `${length} ngày`} · {plan.doneCount}/{plan.itemCount} mục
        </p>
      </div>
      <Progress value={plan.progress} label={`Tiến độ ${plan.planName}`} />
      <Button as={Link} to={`/app/plans/${plan.id}`} variant='secondary' size='sm' className='justify-center'>Mở bảng tuần</Button>
    </Card>
  )
}

/** Latest weight, change over the week, and a quick form to log today's weight. */
const Weight = ({ today, range }) => {
  const toast = useToast()
  const log = useLogWeight()
  const [value, setValue] = useState('')
  if (!today) return <Skeleton className='h-44 rounded-card' />
  const change = range?.summary.weightChangeKg
  const energy = today.energy

  const submit = (event) => {
    event.preventDefault()
    log.mutate(Number(value), {
      onSuccess: () => { setValue(''); toast('Đã ghi cân nặng hôm nay') },
    })
  }

  return (
    <Card className='flex flex-col gap-4 p-5'>
      <div className='flex items-start justify-between gap-3'>
        <div>
          <p className='flex items-center gap-1.5 text-xs font-medium text-muted'><Scale className='size-4' aria-hidden />Cân nặng</p>
          <p className='mt-1 text-2xl font-semibold tabular-nums text-ink'>
            {formatNumber(today.weightKg, 1)}<span className='ml-1 text-sm font-medium text-muted'>kg</span>
          </p>
        </div>
        {change != null && (
          <div className='text-right'>
            <p className='text-xs text-muted'>7 ngày</p>
            <p className='text-sm font-semibold tabular-nums text-ink'>{formatSigned(change)} kg</p>
          </div>
        )}
      </div>
      <form onSubmit={submit} className='flex gap-2'>
        <Input type='number' inputMode='decimal' step='0.1' min={25} max={350} required value={value}
          onChange={(e) => setValue(e.target.value)} aria-label='Cân nặng hôm nay (kg)'
          placeholder={today.weightLoggedToday ? 'Số mới (kg)' : 'Hôm nay (kg)'} className='flex-1' />
        <Button type='submit' variant='secondary' loading={log.isPending}>Lưu</Button>
      </form>
      {log.isError && <p role='alert' className='text-sm text-danger'>{errorMessage(log.error)}</p>}
      {today.weightLoggedToday && <p className='-mt-2 text-xs text-muted'>Đã ghi hôm nay. Ghi lại sẽ thay số cũ.</p>}
      {energy && !energy.missing?.length && (
        <dl className='grid grid-cols-3 gap-2 border-t border-line pt-3 text-center'>
          {[['BMR', energy.bmr], ['TDEE', energy.tdee], ['Mục tiêu', energy.target]].map(([label, number]) => (
            <div key={label}>
              <dt className='text-xs text-muted'>{label}</dt>
              <dd className='text-sm font-semibold tabular-nums text-ink'>{formatNumber(number)}</dd>
            </div>
          ))}
          {energy.goal && <p className='col-span-3 text-xs text-muted'>{GOAL_LABEL[energy.goal] ?? energy.goal} · kcal mỗi ngày</p>}
        </dl>
      )}
    </Card>
  )
}

export const DashboardAside = ({ today, range }) => (
  <div className='flex flex-col gap-4 pt-4 xl:pt-0'>
    <CurrentPlan />
    <Weight today={today} range={range} />
    <SuggestionsCard size={3} />
  </div>
)
