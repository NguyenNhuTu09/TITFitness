import { useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import {
  DndContext, DragOverlay, KeyboardSensor, PointerSensor, TouchSensor, closestCenter, useSensor, useSensors,
} from '@dnd-kit/core'
import { ArrowLeft, CalendarDays, ChevronLeft, ChevronRight, Copy, Eye, Flame, Utensils } from 'lucide-react'

import { errorMessage } from '../../api/client'
import { usePlan, usePlanDays, useRemovePlanItem, useUpdatePlanItem } from '../../api/queries'
import { Avatar, Button, ErrorState, Progress, Skeleton, StatusBadge, useToast } from '../../ui'
import { VisibilityTag } from '../social/SharedPlanCard'
import { DuplicateModal } from './DuplicateModal'
import { DayColumn } from './DayColumn'
import { DayDetailsModal } from './DayDetailsModal'
import { ItemEditModal } from './ItemEditModal'
import { ItemFace } from './PlanItemCard'
import { PlanActions } from './PlanActions'
import { planBadge } from './planLabels'
import { QuickAddModal } from './QuickAddModal'
import { dateRange, daysBetween, shortDate, toWeeks, todayIso, weekday } from '../../lib/dates'

/** Screen reader messages while dragging, in Vietnamese. */
const dayLabel = (days, id) => {
  const day = days.find((d) => d.id === id)
  return day ? `${weekday(day.date)}, ${shortDate(day.date)}` : ''
}
const announcements = (days) => ({
  onDragStart: ({ active }) => `Đã nhấc ${active.data.current.item.name}. Dùng phím mũi tên để chọn ngày, Space để thả, Esc để huỷ.`,
  onDragOver: ({ active, over }) => (over ? `${active.data.current.item.name} đang ở trên ${dayLabel(days, over.id)}.` : 'Không ở trên ngày nào.'),
  onDragEnd: ({ active, over }) => (over ? `Đã chuyển ${active.data.current.item.name} sang ${dayLabel(days, over.id)}.` : 'Đã thả, không đổi ngày.'),
  onDragCancel: ({ active }) => `Đã huỷ, ${active.data.current.item.name} ở nguyên chỗ cũ.`,
})

/** The week to open: ?week=N if given, else the week that holds today, else the first. */
const initialWeek = (weeks, requested) => {
  if (requested != null) return Math.min(Math.max(requested, 0), weeks.length - 1)
  const today = todayIso()
  const index = weeks.findIndex((week) => week.some((day) => day.date === today))
  return index === -1 ? 0 : index
}

const Totals = ({ days, readOnly }) => {
  const sum = (field) => days.reduce((total, day) => total + day[field], 0)
  const format = (value) => value.toLocaleString('vi-VN')
  if (readOnly) {
    return (
      <div className='flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted'>
        <span className='inline-flex items-center gap-1.5'><Utensils className='size-4 text-accent-strong' aria-hidden />Nạp tuần này
          <span className='font-semibold tabular-nums text-ink'>{format(sum('plannedCaloIn'))}</span> kcal</span>
        <span className='inline-flex items-center gap-1.5'><Flame className='size-4 text-warning' aria-hidden />Đốt
          <span className='font-semibold tabular-nums text-ink'>{format(sum('plannedCaloOut'))}</span> kcal</span>
      </div>
    )
  }
  return (
    <div className='flex flex-wrap gap-x-5 gap-y-1 text-sm'>
      <span className='inline-flex items-center gap-1.5 text-muted'>
        <Utensils className='size-4 text-accent-strong' aria-hidden />Nạp tuần này
        <span className='font-semibold tabular-nums text-ink'>{format(sum('caloIn'))}</span>/ {format(sum('plannedCaloIn'))} kcal
      </span>
      <span className='inline-flex items-center gap-1.5 text-muted'>
        <Flame className='size-4 text-warning' aria-hidden />Đốt
        <span className='font-semibold tabular-nums text-ink'>{format(sum('caloOut'))}</span>/ {format(sum('plannedCaloOut'))} kcal
      </span>
    </div>
  )
}

const BoardSkeleton = () => (
  <div className='flex gap-3 overflow-hidden' aria-label='Đang tải'>
    {Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className='h-96 w-[17rem] shrink-0 rounded-card' />)}
  </div>
)

const PlanBoardPage = () => {
  const { id: planId } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const [searchParams, setSearchParams] = useSearchParams()
  const plan = usePlan(planId)
  const days = usePlanDays(planId)
  const updateItem = useUpdatePlanItem()
  const removeItem = useRemovePlanItem()
  const [addingTo, setAddingTo] = useState(null)
  const [noteFor, setNoteFor] = useState(null)
  const [editing, setEditing] = useState(null)
  const [dragged, setDragged] = useState(null)
  const [using, setUsing] = useState(false)
  // Someone else's plan (phase 2): read only, with "Dùng kế hoạch này" to copy it.
  const readOnly = plan.data?.mine === false
  const ownerName = plan.data?.owner && (plan.data.owner.lastFirstName ?? plan.data.owner.userName)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } }),
    useSensor(KeyboardSensor),
  )

  const allDays = days.data ?? []
  const weeks = toWeeks(allDays)
  const requested = searchParams.get('week')
  const weekIndex = weeks.length ? initialWeek(weeks, requested == null ? null : Number(requested) - 1) : 0
  const week = weeks[weekIndex] ?? []
  const todayWeek = weeks.length ? initialWeek(weeks, null) : 0
  const showWeek = (index) => setSearchParams(index === todayWeek ? {} : { week: String(index + 1) }, { replace: true })

  const onError = (error) => toast(errorMessage(error), { tone: 'danger' })
  const change = (day, item, changes) =>
    updateItem.mutate({ planId, dayId: day.id, itemId: item.id, changes }, { onError })

  const itemHandlers = (day, item) => ({
    onToggle: () => change(day, item, { done: !item.done }),
    onSkip: (skipped) => change(day, item, { skipped }),
    onEdit: () => setEditing({ day, item }),
    onRemove: () => removeItem.mutate({ planId, dayId: day.id, itemId: item.id }, {
      onSuccess: () => toast(`Đã xoá ${item.name}`),
      onError,
    }),
  })

  const onDragEnd = ({ active, over }) => {
    setDragged(null)
    const from = active.data.current?.dayId
    if (!over || over.id === from) return
    const day = allDays.find((d) => d.id === from)
    change(day, active.data.current.item, { dayId: over.id })
  }

  if (plan.isError || days.isError) {
    return (
      <div className='mx-auto max-w-3xl p-4 sm:p-6 lg:p-8'>
        <ErrorState title='Không mở được kế hoạch' error={errorMessage(plan.error ?? days.error)}
          onRetry={() => { plan.refetch(); days.refetch() }} />
      </div>
    )
  }

  const badge = plan.data && planBadge(plan.data)

  return (
    <div className='flex min-w-0 flex-col gap-5 p-4 sm:p-6 lg:p-8'>
      <div className='flex flex-col gap-4'>
        {readOnly ? (
          <Link to={`/app/users/${plan.data.owner.id}?tab=plans`} className='inline-flex items-center gap-1 self-start text-sm text-muted no-underline hover:text-ink'>
            <ArrowLeft className='size-4' aria-hidden />Kế hoạch của {ownerName}
          </Link>
        ) : (
          <Link to='/app/plans' className='inline-flex items-center gap-1 self-start text-sm text-muted no-underline hover:text-ink'>
            <ArrowLeft className='size-4' aria-hidden />Kế hoạch
          </Link>
        )}
        {plan.isPending ? <Skeleton className='h-16 max-w-lg' /> : (
          <div className='flex flex-wrap items-start justify-between gap-4'>
            <div className='min-w-0'>
              <div className='flex flex-wrap items-center gap-2'>
                <h1 className='text-2xl font-semibold tracking-tight text-ink sm:text-3xl'>{plan.data.planName}</h1>
                {readOnly
                  ? <StatusBadge icon={Eye}>Chỉ xem</StatusBadge>
                  : <StatusBadge tone={badge.tone} icon={badge.icon}>{badge.label}</StatusBadge>}
                {!readOnly && plan.data.visibility && <VisibilityTag visibility={plan.data.visibility} />}
              </div>
              {readOnly && (
                <Link to={`/app/users/${plan.data.owner.id}`} className='mt-2 inline-flex items-center gap-2 text-sm text-muted no-underline hover:text-ink'>
                  <Avatar src={plan.data.owner.avatar} name={ownerName} size='sm' />
                  <span>Của <span className='font-medium text-ink'>{ownerName}</span> · {plan.data.copyCount} lượt dùng</span>
                </Link>
              )}
              {!readOnly && plan.data.copiedFrom && (
                <p className='mt-1 text-sm text-muted'>
                  Dựa trên <Link to={`/app/plans/${plan.data.copiedFrom.planId}`}>kế hoạch của {plan.data.copiedFrom.owner.lastFirstName ?? plan.data.copiedFrom.owner.userName}</Link>
                </p>
              )}
              <p className='mt-1 flex items-center gap-1.5 text-sm text-muted'>
                <CalendarDays className='size-4' aria-hidden />
                {dateRange(plan.data.dayStart, plan.data.dayEnd)} · {daysBetween(plan.data.dayStart, plan.data.dayEnd)} ngày
              </p>
              {plan.data.descPlan && <p className='mt-2 max-w-2xl text-sm text-muted'>{plan.data.descPlan}</p>}
            </div>
            {readOnly ? (
              <Button size='lg' onClick={() => setUsing(true)}><Copy className='size-4' aria-hidden />Dùng kế hoạch này</Button>
            ) : (
            <div className='flex items-center gap-3'>
              <div className='w-44'>
                <div className='mb-1 flex justify-between text-xs text-muted'>
                  <span>{plan.data.doneCount}/{plan.data.itemCount} mục</span>
                  <span className='font-semibold text-ink'>{plan.data.progress}%</span>
                </div>
                <Progress value={plan.data.progress} label='Tiến độ kế hoạch' tone={plan.data.status === 'COMPLETED' ? 'success' : 'accent'} />
              </div>
              <PlanActions plan={plan.data} onDeleted={() => navigate('/app/plans', { replace: true })}
                onDuplicated={(copy) => navigate(`/app/plans/${copy.id}`)} />
            </div>
            )}
          </div>
        )}
      </div>

      {weeks.length > 0 && (
        <div className='flex flex-wrap items-center justify-between gap-3 rounded-card border border-line bg-surface p-2 pl-4'>
          <Totals days={week} readOnly={readOnly} />
          <nav aria-label='Chọn tuần' className='flex items-center gap-1'>
            {weekIndex !== todayWeek && (
              <Button variant='ghost' size='sm' onClick={() => showWeek(todayWeek)}>
                {allDays.some((d) => d.date === todayIso()) ? 'Tuần này' : 'Tuần đầu'}
              </Button>
            )}
            <Button variant='ghost' size='icon' aria-label='Tuần trước' disabled={weekIndex === 0} onClick={() => showWeek(weekIndex - 1)}>
              <ChevronLeft className='size-5' aria-hidden />
            </Button>
            <span className='min-w-36 text-center text-sm font-medium tabular-nums text-ink' aria-live='polite'>
              Tuần {weekIndex + 1}/{weeks.length}
              <span className='block text-xs font-normal text-muted'>{shortDate(week[0].date)} – {shortDate(week.at(-1).date)}</span>
            </span>
            <Button variant='ghost' size='icon' aria-label='Tuần sau' disabled={weekIndex === weeks.length - 1} onClick={() => showWeek(weekIndex + 1)}>
              <ChevronRight className='size-5' aria-hidden />
            </Button>
          </nav>
        </div>
      )}

      {days.isPending ? <BoardSkeleton /> : (
        <DndContext sensors={sensors} collisionDetection={closestCenter}
          accessibility={{ announcements: announcements(allDays), screenReaderInstructions: { draggable: 'Nhấn Space để nhấc mục, phím mũi tên để chọn ngày, Space để thả.' } }}
          onDragStart={({ active }) => setDragged(active.data.current.item)}
          onDragCancel={() => setDragged(null)}
          onDragEnd={onDragEnd}>
          <div className='-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 sm:scroll-px-6 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0 2xl:grid 2xl:grid-cols-7 2xl:overflow-visible'>
            {week.map((day) => (
              <DayColumn key={day.id} day={day} itemHandlers={itemHandlers} readOnly={readOnly}
                onAdd={() => setAddingTo(day)} onNote={() => setNoteFor(day)} />
            ))}
          </div>
          <DragOverlay dropAnimation={null}>
            {dragged && <div className='w-[16rem]'><ItemFace item={dragged} overlay /></div>}
          </DragOverlay>
        </DndContext>
      )}

      {readOnly && (
        <DuplicateModal plan={plan.data} open={using} onClose={() => setUsing(false)} borrowed
          onDuplicated={(copy) => { toast(`Đã thêm "${copy.planName}" vào kế hoạch của bạn`); navigate(`/app/plans/${copy.id}`) }} />
      )}
      <QuickAddModal planId={planId} day={addingTo} onClose={() => setAddingTo(null)} />
      <DayDetailsModal planId={planId} day={noteFor} onClose={() => setNoteFor(null)} />
      <ItemEditModal planId={planId} target={editing} days={allDays} onClose={() => setEditing(null)} />
    </div>
  )
}

export default PlanBoardPage
