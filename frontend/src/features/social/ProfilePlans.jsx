import { Link } from 'react-router-dom'
import { CalendarDays } from 'lucide-react'
import { errorMessage } from '../../api/client'
import { useUserPlans } from '../../api/queries'
import { Button, EmptyState, ErrorState, Skeleton } from '../../ui'
import { SharedPlanCard } from './SharedPlanCard'

const GRID = 'grid gap-3 sm:grid-cols-2 xl:grid-cols-3'

/** The plans tab of a profile: what the viewer may see (your own: all of them, with who sees each). */
export const ProfilePlans = ({ userId, own, name }) => {
  const query = useUserPlans(userId)
  const plans = query.data?.pages.flatMap((page) => page.items) ?? []

  if (query.isPending) return <div className={GRID}>{[0, 1, 2].map((i) => <Skeleton key={i} className='h-40 rounded-card' />)}</div>
  if (query.isError) return <ErrorState error={errorMessage(query.error)} onRetry={() => query.refetch()} />
  if (plans.length === 0) {
    return own ? (
      <EmptyState icon={CalendarDays} title='Bạn chưa có kế hoạch nào'
        description='Kế hoạch để Công khai hoặc Người theo dõi sẽ hiện ở đây cho người khác xem.'
        action={<Button as={Link} to='/app/plans?new=1' size='sm'>Tạo kế hoạch</Button>} />
    ) : (
      <EmptyState icon={CalendarDays} title={`${name} chưa chia sẻ kế hoạch nào`} />
    )
  }
  return (
    <div className='flex flex-col gap-4'>
      {own && <p className='text-sm text-muted'>Người khác chỉ thấy kế hoạch để Công khai, hoặc Người theo dõi nếu họ theo dõi bạn.</p>}
      <div className={GRID}>{plans.map((plan) => <SharedPlanCard key={plan.id} plan={plan} />)}</div>
      {query.hasNextPage && (
        <Button variant='secondary' className='self-center' loading={query.isFetchingNextPage} onClick={() => query.fetchNextPage()}>Xem thêm</Button>
      )}
    </div>
  )
}
