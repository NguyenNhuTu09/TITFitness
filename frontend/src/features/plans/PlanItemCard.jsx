import { useDraggable } from '@dnd-kit/core'
import { Check, Clock, Dumbbell, GripVertical, MoreVertical, Pencil, Redo2, SkipForward, Trash2, UtensilsCrossed } from 'lucide-react'
import { Button, Menu, cn } from '../../ui'
import { shortTime } from '../../lib/dates'
import { MEAL_LABEL } from './planLabels'

/** "Bữa trưa · 1,5 phần" or "30 phút · 3×12" */
const amount = (item) => item.kind === 'MEAL'
  ? `${MEAL_LABEL[item.mealType] ?? 'Bữa ăn'} · ${String(item.servings ?? 1).replace('.', ',')} phần`
  : [`${item.minutes ?? 0} phút`, item.sets && item.reps ? `${item.sets}×${item.reps}` : null].filter(Boolean).join(' · ')

/** The card's face; also drawn under the pointer while dragging (`overlay`). */
export const ItemFace = ({ item, handle, actions, onToggle, overlay = false, dragging = false, readOnly = false }) => {
  const meal = item.kind === 'MEAL'
  const KindIcon = meal ? UtensilsCrossed : Dumbbell
  return (
    <div className={cn(
      'group flex items-start gap-2 rounded-xl border bg-surface p-2.5 text-left',
      item.done ? 'border-success/30' : 'border-line',
      item.skipped && 'border-dashed bg-transparent',
      dragging && 'opacity-40',
      overlay && 'rotate-1 cursor-grabbing shadow-card ring-2 ring-accent',
    )}>
      {readOnly ? (
        <span aria-hidden className='mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-surface-2'>
          <KindIcon className={cn('size-3.5', meal ? 'text-accent-strong' : 'text-warning')} />
        </span>
      ) : (
      <button type='button' onClick={onToggle} disabled={!onToggle}
        aria-pressed={item.done} aria-label={item.done ? `Bỏ tick ${item.name}` : `Đánh dấu đã xong ${item.name}`}
        className={cn(
          'mt-0.5 grid size-6 shrink-0 place-items-center rounded-full border-2 transition-colors',
          item.done ? 'border-success bg-success text-white' : 'border-line text-transparent hover:border-accent-strong hover:text-accent-strong',
        )}>
        <Check className='size-3.5' strokeWidth={3} aria-hidden />
      </button>
      )}
      <div className='min-w-0 flex-1'>
        <p className={cn('text-sm leading-snug font-medium text-ink', (item.skipped || item.done) && 'text-muted', item.skipped && 'line-through')}>
          {item.name}
        </p>
        <p className='mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted'>
          <span className='inline-flex items-center gap-1'>
            <KindIcon className={cn('size-3.5', meal ? 'text-accent-strong' : 'text-warning')} aria-hidden />{amount(item)}
          </span>
          {item.time && <span className='inline-flex items-center gap-1'><Clock className='size-3.5' aria-hidden />{shortTime(item.time)}</span>}
        </p>
        <p className='mt-1 text-xs font-semibold tabular-nums text-ink'>
          {meal ? '+' : '−'}{item.calories ?? 0} kcal
          {item.skipped && <span className='ml-2 font-medium text-muted'>· Bỏ qua</span>}
        </p>
      </div>
      <div className='-mr-1 flex flex-col items-center'>
        {actions}
        {handle}
      </div>
    </div>
  )
}

/** An item on the board: tick, menu (edit, skip, delete) and a handle to drag it to another day. */
export const PlanItemCard = ({ item, day, onToggle, onSkip, onEdit, onRemove, readOnly = false }) => {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, isDragging } = useDraggable({
    id: item.id,
    data: { item, dayId: day.id },
    disabled: readOnly,
  })
  if (readOnly) return <li><ItemFace item={item} readOnly /></li>

  const actions = (
    <Menu align='end' label={`Thao tác với ${item.name}`}
      items={[
        { label: 'Sửa', icon: Pencil, onSelect: onEdit },
        item.skipped
          ? { label: 'Không bỏ qua nữa', icon: Redo2, onSelect: () => onSkip(false) }
          : { label: 'Bỏ qua hôm nay', icon: SkipForward, onSelect: () => onSkip(true) },
        { label: 'Xoá', icon: Trash2, danger: true, onSelect: onRemove },
      ]}
      trigger={(props) => (
        <Button {...props} variant='ghost' size='icon' className='size-7 rounded-lg text-muted' aria-label={`Thao tác với ${item.name}`}>
          <MoreVertical className='size-4' aria-hidden />
        </Button>
      )} />
  )

  const handle = (
    <button type='button' ref={setActivatorNodeRef} {...attributes} {...listeners}
      aria-label={`Kéo ${item.name} sang ngày khác`}
      aria-roledescription='mục kéo được'
      className='grid size-7 cursor-grab touch-none place-items-center rounded-lg text-muted hover:bg-surface-2 hover:text-ink active:cursor-grabbing'>
      <GripVertical className='size-4' aria-hidden />
    </button>
  )

  return (
    <li ref={setNodeRef}>
      <ItemFace item={item} handle={handle} actions={actions} onToggle={onToggle} dragging={isDragging} />
    </li>
  )
}
