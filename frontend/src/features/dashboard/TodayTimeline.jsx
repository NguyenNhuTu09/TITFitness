import { Link } from 'react-router-dom'
import { CalendarPlus, Check, Dumbbell, UtensilsCrossed } from 'lucide-react'
import { errorMessage } from '../../api/client'
import { useTickTodayItem } from '../../api/queries'
import { shortTime } from '../../lib/dates'
import { MEAL_LABEL } from '../plans/planLabels'
import { Button, Card, CardHeader, EmptyState, Progress, Skeleton, StatusBadge, cn, useToast } from '../../ui'

const amount = (item) => item.kind === 'MEAL'
  ? `${MEAL_LABEL[item.mealType] ?? 'Bữa ăn'} · ${String(item.servings ?? 1).replace('.', ',')} phần`
  : `${item.minutes ?? 0} phút`

const Row = ({ entry, next, onTick }) => {
  const { item } = entry
  const meal = item.kind === 'MEAL'
  const Icon = meal ? UtensilsCrossed : Dumbbell
  return (
    <li className={cn('relative flex gap-3 pb-4 last:pb-0', next && 'rounded-xl')}>
      <span className='w-11 shrink-0 pt-1.5 text-right text-xs tabular-nums text-muted'>{shortTime(item.time) || '—'}</span>
      <div className={cn('flex min-w-0 flex-1 items-start gap-3 rounded-xl border p-3',
        next ? 'border-accent-strong/50 bg-accent/10' : 'border-line bg-surface',
        item.skipped && 'border-dashed bg-transparent')}>
        <button type='button' onClick={onTick} aria-pressed={item.done}
          aria-label={item.done ? `Bỏ tick ${item.name}` : `Đánh dấu đã xong ${item.name}`}
          className={cn('mt-0.5 grid size-6 shrink-0 place-items-center rounded-full border-2 transition-colors',
            item.done ? 'border-success bg-success text-white' : 'border-line text-transparent hover:border-accent-strong hover:text-accent-strong')}>
          <Check className='size-3.5' strokeWidth={3} aria-hidden />
        </button>
        <div className='min-w-0 flex-1'>
          <div className='flex flex-wrap items-center gap-2'>
            <p className={cn('text-sm font-medium text-ink', (item.done || item.skipped) && 'text-muted', item.skipped && 'line-through')}>{item.name}</p>
            {next && <StatusBadge tone='accent'>Tiếp theo</StatusBadge>}
            {item.skipped && <StatusBadge>Bỏ qua</StatusBadge>}
          </div>
          <p className='mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-muted'>
            <span className='inline-flex items-center gap-1'>
              <Icon className={cn('size-3.5', meal ? 'text-accent-strong' : 'text-warning')} aria-hidden />{amount(item)}
            </span>
            <span className='truncate'>· {entry.planName}</span>
          </p>
        </div>
        <span className='shrink-0 text-sm font-semibold tabular-nums text-ink'>{meal ? '+' : '−'}{item.calories ?? 0}<span className='ml-0.5 text-xs font-normal text-muted'>kcal</span></span>
      </div>
    </li>
  )
}

/** Today's meals and workouts from every plan, in time order, with the next one marked; tick them here. */
export const TodayTimeline = ({ today }) => {
  const toast = useToast()
  const tick = useTickTodayItem()

  if (!today) return <Skeleton className='h-80 rounded-card' />
  const items = today.items
  const planned = items.filter((entry) => !entry.item.skipped)
  const done = planned.filter((entry) => entry.item.done).length

  const onTick = (entry) => tick.mutate(
    { planId: entry.planId, dayId: entry.dayId, itemId: entry.item.id, done: !entry.item.done },
    { onError: (error) => toast(errorMessage(error), { tone: 'danger' }) },
  )

  return (
    <Card>
      <CardHeader title='Hôm nay'
        description={items.length ? `${done}/${planned.length} mục đã xong` : 'Chưa có mục nào'}
        action={<Button as={Link} to='/app/plans' variant='ghost' size='sm'>Mở kế hoạch</Button>} />
      <div className='flex flex-col gap-4 p-5'>
        {items.length > 0 && <Progress value={planned.length ? (100 * done) / planned.length : 0} label='Tiến độ hôm nay' />}
        {items.length === 0 ? (
          <EmptyState icon={CalendarPlus} title='Hôm nay chưa có gì trong kế hoạch'
            description='Thêm bữa ăn và bài tập vào ngày hôm nay, rồi tick ở đây khi đã làm.'
            action={<Button as={Link} to='/app/plans' size='sm'>Lên kế hoạch</Button>} />
        ) : (
          <ol className='list-none pl-0'>
            {items.map((entry) => (
              <Row key={entry.item.id} entry={entry} next={today.next?.item.id === entry.item.id && !entry.item.done}
                onTick={() => onTick(entry)} />
            ))}
          </ol>
        )}
      </div>
    </Card>
  )
}
