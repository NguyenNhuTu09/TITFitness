import { useSuggestions } from '../../api/queries'
import { Card, CardHeader, Skeleton } from '../../ui'
import { UserRow } from './FollowListModal'

/** "Gợi ý theo dõi": a few people with the same goal, not followed yet. Hidden when there is nobody to suggest. */
export const SuggestionsCard = ({ size = 5, className }) => {
  const query = useSuggestions(size)
  if (query.isError || (query.isSuccess && query.data.length === 0)) return null
  return (
    <Card className={className}>
      <CardHeader title='Gợi ý theo dõi' description='Cùng mục tiêu với bạn' />
      <div className='px-5 pb-3'>
        {query.isPending ? (
          <div className='flex flex-col gap-2 pb-2'>{[0, 1, 2].map((i) => <Skeleton key={i} className='h-12 rounded-xl' />)}</div>
        ) : (
          <ul aria-label='Gợi ý theo dõi' className='m-0 list-none divide-y divide-line p-0'>
            {query.data.map((card) => <UserRow key={card.id} card={card} compact />)}
          </ul>
        )}
      </div>
    </Card>
  )
}

