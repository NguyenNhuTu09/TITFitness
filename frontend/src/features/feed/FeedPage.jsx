import { Link, useSearchParams } from 'react-router-dom'
import { Compass, Newspaper, UserPlus } from 'lucide-react'
import { errorMessage } from '../../api/client'
import { useExplorePlans, useFeed } from '../../api/queries'
import { useLoadMoreOnView } from '../../hooks/useLoadMoreOnView'
import { Aside } from '../../layout/Aside'
import { PageHeader } from '../../layout/PageHeader'
import { Button, Chip, EmptyState, ErrorState, Skeleton, TabPanel, Tabs } from '../../ui'
import { SharedPlanCard } from '../social/SharedPlanCard'
import { SuggestionsCard } from '../social/SuggestionsCard'
import { FeedEntry } from './FeedEntry'

const TABS = [
  { value: 'following', label: 'Đang theo dõi' },
  { value: 'explore', label: 'Khám phá' },
]
const TYPES = [
  { value: '', label: 'Tất cả' },
  { value: 'FOOD', label: 'Món ăn' },
  { value: 'EXERCISE', label: 'Bài tập' },
  { value: 'PLAN', label: 'Kế hoạch' },
]
const SORTS = [
  { value: 'POPULAR', label: 'Nhiều người dùng' },
  { value: 'NEWEST', label: 'Mới nhất' },
]

const MoreButton = ({ query }) => {
  const sentinel = useLoadMoreOnView(query)
  if (!query.hasNextPage) return null
  return (
    <div ref={sentinel} className='flex justify-center py-2'>
      <Button variant='secondary' loading={query.isFetchingNextPage} onClick={() => query.fetchNextPage()}>Xem thêm</Button>
    </div>
  )
}

const Following = ({ type, setType }) => {
  const query = useFeed(type)
  const entries = query.data?.pages.flatMap((page) => page.items) ?? []
  return (
    <div className='flex flex-col gap-4'>
      <div className='flex flex-wrap gap-2' role='group' aria-label='Loại bài đăng'>
        {TYPES.map((t) => <Chip key={t.value} selected={type === t.value} onClick={() => setType(t.value)}>{t.label}</Chip>)}
      </div>
      {query.isPending && [0, 1, 2].map((i) => <Skeleton key={i} className='h-36 rounded-card' />)}
      {query.isError && <ErrorState error={errorMessage(query.error)} onRetry={() => query.refetch()} />}
      {query.isSuccess && entries.length === 0 && (
        type ? <EmptyState icon={Newspaper} title='Chưa có bài đăng loại này' description='Thử chọn “Tất cả”.' /> : (
          <div className='flex flex-col gap-4'>
            <EmptyState icon={UserPlus} title='Bảng tin còn trống'
              description='Theo dõi vài người để thấy món ăn, bài tập và kế hoạch mới của họ ở đây.' />
            <SuggestionsCard size={8} className='xl:hidden' />
          </div>
        )
      )}
      {entries.length > 0 && (
        <ol aria-label='Bảng tin' className='m-0 flex list-none flex-col divide-y divide-line p-0'>
          {entries.map((entry) => <li key={entry.id} className='py-4 first:pt-0'><FeedEntry entry={entry} /></li>)}
        </ol>
      )}
      <MoreButton query={query} />
    </div>
  )
}

const Explore = ({ sort, setSort }) => {
  const query = useExplorePlans(sort)
  const plans = query.data?.pages.flatMap((page) => page.items) ?? []
  return (
    <div className='flex flex-col gap-4'>
      <div className='flex flex-wrap items-center justify-between gap-2'>
        <div className='flex flex-wrap gap-2' role='group' aria-label='Sắp xếp kế hoạch'>
          {SORTS.map((s) => <Chip key={s.value} selected={sort === s.value} onClick={() => setSort(s.value)}>{s.label}</Chip>)}
        </div>
        <div className='flex gap-2 text-sm'>
          <Button as={Link} to='/app/menu?sort=POPULAR' variant='ghost' size='sm'>Món ăn được thích nhiều</Button>
          <Button as={Link} to='/app/exercises?sort=POPULAR' variant='ghost' size='sm'>Bài tập được thích nhiều</Button>
        </div>
      </div>
      {query.isPending && <div className='grid gap-3 sm:grid-cols-2'>{[0, 1, 2, 3].map((i) => <Skeleton key={i} className='h-44 rounded-card' />)}</div>}
      {query.isError && <ErrorState error={errorMessage(query.error)} onRetry={() => query.refetch()} />}
      {query.isSuccess && plans.length === 0 && <EmptyState icon={Compass} title='Chưa có kế hoạch công khai nào' />}
      {plans.length > 0 && (
        <div className='grid gap-3 sm:grid-cols-2'>
          {plans.map((plan) => <SharedPlanCard key={plan.id} plan={plan} showOwner />)}
        </div>
      )}
      <MoreButton query={query} />
    </div>
  )
}

/** Bảng tin: posts of people you follow, and Khám phá with everyone's public plans. */
const FeedPage = () => {
  const [searchParams, setSearchParams] = useSearchParams()
  const tab = searchParams.get('tab') === 'explore' ? 'explore' : 'following'
  const set = (changes) => setSearchParams((current) => {
    const next = new URLSearchParams(current)
    Object.entries(changes).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key)))
    return next
  }, { replace: true })

  return (
    <div className='mx-auto flex w-full max-w-3xl flex-col gap-5 p-4 sm:p-6 lg:p-8'>
      <PageHeader title='Bảng tin' description='Món ăn, bài tập và kế hoạch mới của những người bạn theo dõi.' />
      <Tabs id='feed' label='Bảng tin' value={tab} tabs={TABS} className='self-start'
        onChange={(value) => set({ tab: value === 'following' ? null : value, type: null, sort: null })} />
      <TabPanel tabsId='feed' value={tab} className='focus:outline-none'>
        {tab === 'following'
          ? <Following type={searchParams.get('type') ?? ''} setType={(type) => set({ type })} />
          : <Explore sort={searchParams.get('sort') === 'NEWEST' ? 'NEWEST' : 'POPULAR'} setSort={(sort) => set({ sort: sort === 'POPULAR' ? null : sort })} />}
      </TabPanel>
      <Aside>
        <SuggestionsCard />
      </Aside>
    </div>
  )
}

export default FeedPage
