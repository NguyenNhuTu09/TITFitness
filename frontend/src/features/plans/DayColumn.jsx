import { useDroppable } from '@dnd-kit/core'
import { Flame, NotebookPen, Plus, Utensils } from 'lucide-react'
import { Button, StatusBadge, cn } from '../../ui'
import { shortDate, todayIso, weekday } from '../../lib/dates'
import { PlanItemCard } from './PlanItemCard'

/** "450 / 1.200" — done against planned. */
const CalorieLine = ({ icon: Icon, label, done, planned, tone }) => (
  <div className='flex items-center justify-between gap-2 text-xs'>
    <span className='inline-flex items-center gap-1 text-muted'><Icon className={cn('size-3.5', tone)} aria-hidden />{label}</span>
    <span className='tabular-nums'>
      <span className='font-semibold text-ink'>{done.toLocaleString('vi-VN')}</span>
      <span className='text-muted'> / {planned.toLocaleString('vi-VN')} kcal</span>
    </span>
  </div>
)

/** One day of the board: totals at the top, its items, and a drop zone for items dragged from other days. */
export const DayColumn = ({ day, onAdd, onNote, itemHandlers, readOnly = false, className }) => {
  const { setNodeRef, isOver, active } = useDroppable({ id: day.id })
  const today = day.date === todayIso()
  const past = day.date < todayIso()
  const fromElsewhere = active && active.data.current?.dayId !== day.id

  return (
    <section aria-label={`${weekday(day.date)}, ${shortDate(day.date)}`}
      className={cn(
        'flex w-[17rem] shrink-0 snap-start flex-col rounded-card border bg-surface-2/60 transition-colors 2xl:w-auto',
        today ? 'border-accent-strong/60' : 'border-line',
        isOver && fromElsewhere && 'border-accent-strong bg-accent/15',
        className,
      )}>
      <header className='flex flex-col gap-2 border-b border-line p-3'>
        <div className='flex items-start justify-between gap-2'>
          <div>
            <p className={cn('text-sm font-semibold', past && !today ? 'text-muted' : 'text-ink')}>
              {weekday(day.date)} <span className='font-normal text-muted'>{shortDate(day.date)}</span>
            </p>
            <p className='text-xs text-muted'>{day.dayName}</p>
          </div>
          <div className='flex items-center gap-1'>
            {today && <StatusBadge tone='accent'>Hôm nay</StatusBadge>}
            {!readOnly && <Button variant='ghost' size='icon' onClick={onNote}
              aria-label={day.note ? 'Xem ghi chú và calo thêm' : 'Thêm ghi chú và calo ngoài kế hoạch'}
              className={cn('size-7 rounded-lg', day.note || day.extraCaloIn || day.extraCaloOut ? 'text-accent-strong' : 'text-muted')}>
              <NotebookPen className='size-4' aria-hidden />
            </Button>}
          </div>
        </div>
        {readOnly ? (
          <p className='flex justify-between text-xs text-muted'>
            <span className='inline-flex items-center gap-1'><Utensils className='size-3.5 text-accent-strong' aria-hidden />{day.plannedCaloIn.toLocaleString('vi-VN')} kcal</span>
            <span className='inline-flex items-center gap-1'><Flame className='size-3.5 text-warning' aria-hidden />{day.plannedCaloOut.toLocaleString('vi-VN')} kcal</span>
          </p>
        ) : (
          <>
            <CalorieLine icon={Utensils} label='Nạp' done={day.caloIn} planned={day.plannedCaloIn} tone='text-accent-strong' />
            <CalorieLine icon={Flame} label='Đốt' done={day.caloOut} planned={day.plannedCaloOut} tone='text-warning' />
          </>
        )}
        {day.note && <p className='line-clamp-2 rounded-lg bg-surface px-2 py-1 text-xs text-muted'>{day.note}</p>}
      </header>

      <ul ref={setNodeRef} className='flex min-h-24 flex-1 list-none flex-col gap-2 p-2 pl-2'>
        {day.items.map((item) => (
          <PlanItemCard key={item.id} item={item} day={day} readOnly={readOnly} {...itemHandlers(day, item)} />
        ))}
        {day.items.length === 0 && (
          <li className='grid flex-1 place-items-center rounded-xl border border-dashed border-line px-3 py-6 text-center text-xs text-muted'>
            {readOnly ? 'Ngày nghỉ' : isOver && fromElsewhere ? 'Thả vào đây' : 'Chưa có gì. Thêm bữa ăn, bài tập hoặc kéo thẻ vào đây.'}
          </li>
        )}
      </ul>

      {!readOnly && <div className='p-2 pt-0'>
        <Button variant='ghost' size='sm' onClick={onAdd} className='w-full justify-center text-muted hover:text-ink'>
          <Plus className='size-4' aria-hidden />Thêm
        </Button>
      </div>}
    </section>
  )
}
