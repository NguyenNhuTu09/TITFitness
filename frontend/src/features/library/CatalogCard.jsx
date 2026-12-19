import { fallbackTo } from '../../Components/Utils/images'
import { Card, StatusBadge, cn } from '../../ui'
import { DIFFICULTY_TONE } from './catalogConfig'
import { ReactionButtons } from './ReactionButtons'

/**
 * One food or exercise in the library, as a grid card or a list row. The whole card is a button that opens the
 * detail; like and save are separate buttons inside.
 */
export const CatalogCard = ({ config, item, view, selected, onSelect, onReactionError }) => {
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

  return (
    <Card className={cn('relative flex flex-col overflow-hidden transition hover:-translate-y-0.5', selected && 'ring-2 ring-accent-strong')}>
      {open}
      <img src={image} onError={fallbackTo(config.placeholder)} alt='' loading='lazy'
        className='aspect-[4/3] w-full bg-surface-2 object-cover' />
      <div className='flex flex-1 flex-col gap-2 p-4'>
        <div className='flex items-start justify-between gap-2'>
          <h2 className='text-base leading-snug font-semibold text-ink'>{name}</h2>
          {badge}
        </div>
        <p className='text-sm text-muted'>{config.type(item)}</p>
        <div className='mt-auto flex items-center justify-between gap-2 pt-2'>
          <div className='flex flex-wrap gap-x-3 text-sm text-muted'>
            {facts.map(({ icon: Icon, label }) => (
              <span key={label} className='inline-flex items-center gap-1'><Icon className='size-4' aria-hidden />{label}</span>
            ))}
          </div>
          <div className='relative z-10'>
            <ReactionButtons kind={config.kind} item={item} size='sm' onError={onReactionError} />
          </div>
        </div>
      </div>
    </Card>
  )
}
