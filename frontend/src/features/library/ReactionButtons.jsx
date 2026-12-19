import { Bookmark, Heart } from 'lucide-react'
import { useReaction } from '../../api/queries'
import { cn } from '../../ui'

/** Like and save toggles; the counts change at once and roll back if the server refuses. */
export const ReactionButtons = ({ kind, item, size = 'md', onError }) => {
  const reaction = useReaction(kind)
  const toggle = (event, type, on) => {
    event.stopPropagation()
    reaction.mutate({ id: item.id, reaction: type, on }, { onError })
  }
  const base = cn(
    'inline-flex items-center gap-1.5 rounded-full border font-medium transition-colors',
    size === 'sm' ? 'h-8 px-2.5 text-xs' : 'h-10 px-4 text-sm',
  )
  return (
    <div className='flex items-center gap-2'>
      <button type='button' aria-pressed={item.likedByMe} onClick={(e) => toggle(e, 'like', !item.likedByMe)}
        aria-label={item.likedByMe ? 'Bỏ thích' : 'Thích'}
        className={cn(base, item.likedByMe ? 'border-danger/30 bg-danger-soft text-danger' : 'border-line bg-surface text-ink hover:bg-surface-2')}>
        <Heart className={cn('size-4', item.likedByMe && 'fill-current')} aria-hidden />
        <span className='tabular-nums'>{item.likeCount}</span>
      </button>
      <button type='button' aria-pressed={item.savedByMe} onClick={(e) => toggle(e, 'save', !item.savedByMe)}
        aria-label={item.savedByMe ? 'Bỏ lưu' : 'Lưu'}
        className={cn(base, item.savedByMe ? 'border-transparent bg-ink text-surface' : 'border-line bg-surface text-ink hover:bg-surface-2')}>
        <Bookmark className={cn('size-4', item.savedByMe && 'fill-current')} aria-hidden />
        {size === 'sm' ? <span className='tabular-nums'>{item.saveCount}</span> : <span>{item.savedByMe ? 'Đã lưu' : 'Lưu'}</span>}
      </button>
    </div>
  )
}
