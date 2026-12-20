import { Link, useNavigate } from 'react-router-dom'
import { errorMessage } from '../../api/client'
import { timeAgo } from '../../lib/format'
import { Avatar, useToast } from '../../ui'
import { CatalogCard } from '../library/CatalogCard'
import { catalogConfig } from '../library/catalogConfig'
import { SharedPlanCard, VisibilityTag } from '../social/SharedPlanCard'

const VERB = { FOOD: 'đã đăng một món ăn', EXERCISE: 'đã đăng một bài tập', PLAN: 'đã chia sẻ một kế hoạch' }

/** One post in the feed: who, what and when, then the food, exercise or plan itself. */
export const FeedEntry = ({ entry }) => {
  const navigate = useNavigate()
  const toast = useToast()
  const name = entry.author.lastFirstName ?? entry.author.userName
  const content = entry.food ?? entry.exercise ?? entry.plan
  const kind = entry.type === 'FOOD' ? 'food' : entry.type === 'EXERCISE' ? 'exercise' : null

  return (
    <article className='flex flex-col gap-3' aria-label={`${name} ${VERB[entry.type]}`}>
      <header className='flex items-center gap-3'>
        <Link to={`/app/users/${entry.author.id}`} className='shrink-0 no-underline' aria-label={name}>
          <Avatar src={entry.author.avatar} name={name} />
        </Link>
        <p className='min-w-0 text-sm text-muted'>
          <Link to={`/app/users/${entry.author.id}`} className='font-semibold text-ink no-underline hover:underline'>{name}</Link>
          {' '}{VERB[entry.type]}
          <span className='block text-xs'>
            <time dateTime={entry.createdAt}>{timeAgo(entry.createdAt)}</time>
            {content?.visibility === 'FOLLOWERS' && <> · <VisibilityTag visibility='FOLLOWERS' /></>}
          </span>
        </p>
      </header>
      {kind && content && (
        <CatalogCard config={catalogConfig[kind]} item={content} view='list' selected={false}
          onSelect={(id) => navigate(`${catalogConfig[kind].path}?selected=${id}`)}
          onReactionError={(error) => toast(errorMessage(error), { tone: 'danger' })} />
      )}
      {entry.plan && <SharedPlanCard plan={entry.plan} />}
    </article>
  )
}
