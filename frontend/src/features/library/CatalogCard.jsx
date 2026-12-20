import { Heart, Plus } from 'lucide-react'
import { useReaction } from '../../api/queries'
import { fallbackTo } from '../../Components/Utils/images'
import { formatNumber } from '../../lib/format'
import { Button, Card, StatusBadge, VISIBILITY, cn } from '../../ui'
import { DIFFICULTY_TONE } from './catalogConfig'
import { ReactionButtons } from './ReactionButtons'

/** Heart on the card's photo; the count is on the detail panel. */
const LikeToggle = ({ kind, item, onError }) => {
  const reaction = useReaction(kind)
  const liked = item.likedByMe
  return (
    <button type='button' aria-pressed={liked} aria-label={`${liked ? 'Bỏ thích' : 'Thích'} (${item.likeCount} lượt thích)`}
      onClick={(event) => {
        event.stopPropagation()
        reaction.mutate({ id: item.id, reaction: 'like', on: !liked }, { onError })
      }}
      className={cn(
        'pointer-events-auto absolute top-2 right-2 z-10 grid size-8 place-items-center rounded-full bg-surface/90 shadow-card backdrop-blur transition-colors',
        liked ? 'text-danger' : 'text-muted hover:text-ink',
      )}>
      <Heart className={cn('size-4', liked && 'fill-current')} aria-hidden />
    </button>
  )
}

/**
 * One food or exercise in the library, as a compact grid card or a list row. The card opens the detail;
 * like and "add to plan" are separate buttons inside.
 */
/** "Người theo dõi" / "Chỉ mình tôi" on the photo of an item that is not public. */
const VisibilityChip = ({ visibility, className }) => {
  const { label, icon: Icon } = VISIBILITY[visibility]
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full bg-black/60 px-2 py-0.5 text-[11px] font-medium text-white backdrop-blur', className)}>
      <Icon className='size-3' aria-hidden />{label}
    </span>
  )
}

export const CatalogCard = ({ config, item, view, selected, onSelect, onAdd, onReactionError }) => {
  const name = config.name(item)
  const image = config.image(item) || config.placeholder
  const facts = config.facts(item)
  const badge = item.difficulty && (
    <StatusBadge tone={DIFFICULTY_TONE[item.difficulty] ?? 'neutral'}>{item.difficulty}</StatusBadge>
  )

  const open = (
    <button type='button' onClick={() => onSelect(item.id)} aria-pressed={selected}
      className='absolute inset-0 z-0 rounded-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-strong'>
      <span className='sr-only'>Xem chi tiết {name}</span>
    </button>
  )

  if (view === 'list') {
    return (
      <Card className={cn('relative flex items-center gap-4 p-3 transition-colors hover:bg-surface-2', selected && 'ring-2 ring-accent-strong')}>
        {open}
        <img src={image} onError={fallbackTo(config.placeholder)} alt='' loading='lazy'
          className='size-16 shrink-0 rounded-xl bg-surface-2 object-cover' />
        <div className='min-w-0 flex-1'>
          <div className='flex items-center gap-2'>
            <h2 className='truncate text-sm font-semibold text-ink'>{name}</h2>
            {badge}
          </div>
          <p className='mt-0.5 truncate text-sm text-muted'>{config.type(item)}</p>
          <div className='mt-1 flex flex-wrap gap-x-4 text-xs text-muted'>
            {facts.map(({ icon: Icon, label }) => (
              <span key={label} className='inline-flex items-center gap-1'><Icon className='size-3.5' aria-hidden />{label}</span>
            ))}
          </div>
        </div>
        <div className='relative z-10 hidden sm:block'>
          <ReactionButtons kind={config.kind} item={item} size='sm' onError={onReactionError} />
        </div>
      </Card>
    )
  }

  const [, secondFact] = facts
  return (
    <Card className={cn(
      'group relative flex flex-col gap-3 p-2.5 transition hover:-translate-y-0.5 hover:border-accent-strong/40',
      selected && 'border-accent-strong ring-1 ring-accent-strong',
    )}>
      {open}
      {/* Photo and text let clicks through to the card's button; the heart and "Thêm" take their own. */}
      <div className='pointer-events-none relative'>
        <img src={image} onError={fallbackTo(config.placeholder)} alt='' loading='lazy'
          className='aspect-[3/2] w-full rounded-xl bg-surface-2 object-cover' />
        {badge && <span className='absolute top-2 left-2'>{badge}</span>}
        {item.visibility && item.visibility !== 'PUBLIC' && (
          <VisibilityChip visibility={item.visibility} className={badge ? 'absolute bottom-2 left-2' : 'absolute top-2 left-2'} />
        )}
        <LikeToggle kind={config.kind} item={item} onError={onReactionError} />
      </div>
      <div className='flex flex-1 flex-col gap-1 px-1'>
        <h2 className='line-clamp-2 text-sm leading-snug font-semibold text-ink'>{name}</h2>
        <p className='line-clamp-2 text-xs text-muted max-sm:hidden'>
          {config.description(item) || config.type(item)}
        </p>
      </div>
      <div className='flex items-end justify-between gap-2 px-1 pb-0.5'>
        <div className='min-w-0'>
          <p className='text-base leading-tight font-semibold text-accent-strong tabular-nums'>
            {formatNumber(config.energy(item))}<span className='ml-1 text-xs font-medium text-muted'>kcal</span>
          </p>
          {secondFact && <p className='truncate text-xs text-muted'>{config.energyNote ?? secondFact.label}</p>}
        </div>
        {onAdd && (
          <Button size='icon-sm' variant='soft' className='relative z-10 rounded-full' title='Thêm vào kế hoạch'
            onClick={() => onAdd(item)} aria-label={`Thêm ${name} vào kế hoạch`}>
            <Plus className='size-4' aria-hidden />
          </Button>
        )}
      </div>
    </Card>
  )
}
