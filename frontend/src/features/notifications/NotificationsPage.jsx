import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Bell, CheckCheck, Copy, Heart, UserCheck, UserPlus, Wifi, WifiOff } from 'lucide-react'
import { errorMessage } from '../../api/client'
import { useAnswerRequest, useFollowRequests, useMarkRead, useNotifications } from '../../api/queries'
import { useLoadMoreOnView } from '../../hooks/useLoadMoreOnView'
import { timeAgo } from '../../lib/format'
import { PageHeader } from '../../layout/PageHeader'
import { useRealtime } from '../../realtime/realtimeContext'
import { Avatar, Button, EmptyState, ErrorState, Skeleton, TabPanel, Tabs, cn, useToast } from '../../ui'
import { actorName, notificationLink, notificationText } from './notificationText'

const ICON = { FOLLOW: UserPlus, FOLLOW_REQUEST: UserPlus, FOLLOW_ACCEPTED: UserCheck, LIKE_FOOD: Heart, LIKE_EXERCISE: Heart, PLAN_COPIED: Copy }

const More = ({ query }) => {
  const ref = useLoadMoreOnView(query)
  if (!query.hasNextPage) return null
  return (
    <div ref={ref} className='flex justify-center py-3'>
      <Button variant='secondary' size='sm' loading={query.isFetchingNextPage} onClick={() => query.fetchNextPage()}>Xem thêm</Button>
    </div>
  )
}

const AllNotifications = () => {
  const navigate = useNavigate()
  const query = useNotifications()
  const markRead = useMarkRead()
  const items = query.data?.pages.flatMap((page) => page.items) ?? []

  if (query.isPending) return <div className='flex flex-col gap-2'>{[0, 1, 2, 3].map((i) => <Skeleton key={i} className='h-16 rounded-xl' />)}</div>
  if (query.isError) return <ErrorState error={errorMessage(query.error)} onRetry={() => query.refetch()} />
  if (items.length === 0) return <EmptyState icon={Bell} title='Chưa có thông báo' description='Khi có người theo dõi, thích món ăn hay dùng kế hoạch của bạn, bạn sẽ thấy ở đây.' />

  const open = (n) => {
    if (!n.read) markRead.mutate([n.id])
    navigate(notificationLink(n))
  }
  return (
    <div className='flex flex-col gap-2'>
      {items.some((n) => !n.read) && (
        <Button variant='ghost' size='sm' className='self-end' onClick={() => markRead.mutate()}>
          <CheckCheck className='size-4' aria-hidden />Đánh dấu tất cả đã đọc
        </Button>
      )}
      <ul aria-label='Thông báo' className='m-0 flex list-none flex-col gap-1 p-0'>
        {items.map((n) => {
          const Icon = ICON[n.type] ?? Bell
          return (
            <li key={n.id}>
              <button type='button' onClick={() => open(n)}
                className={cn('flex w-full items-center gap-3 rounded-xl p-3 text-left transition-colors hover:bg-surface-2', !n.read && 'bg-accent/10')}>
                <span className='relative shrink-0'>
                  <Avatar src={n.actor.avatar} name={actorName(n)} />
                  <span className='absolute -right-1 -bottom-1 grid size-5 place-items-center rounded-full border-2 border-surface bg-accent text-accent-ink'>
                    <Icon className='size-3' aria-hidden />
                  </span>
                </span>
                <span className='min-w-0 flex-1 text-sm'>
                  <span className='font-semibold text-ink'>{actorName(n)}</span> <span className='text-ink'>{notificationText(n)}</span>
                  <span className='block text-xs text-muted'><time dateTime={n.createdAt}>{timeAgo(n.createdAt)}</time></span>
                </span>
                {!n.read && <span className='size-2.5 shrink-0 rounded-full bg-accent-strong' aria-label='chưa đọc' />}
              </button>
            </li>
          )
        })}
      </ul>
      <More query={query} />
    </div>
  )
}

const FollowRequests = () => {
  const toast = useToast()
  const query = useFollowRequests()
  const answer = useAnswerRequest()
  const cards = query.data?.pages.flatMap((page) => page.items) ?? []
  if (query.isPending) return <Skeleton className='h-16 rounded-xl' />
  if (query.isError) return <ErrorState error={errorMessage(query.error)} onRetry={() => query.refetch()} />
  if (cards.length === 0) {
    return <EmptyState icon={UserPlus} title='Không có yêu cầu nào' description='Khi tài khoản của bạn ở chế độ riêng tư, yêu cầu theo dõi sẽ hiện ở đây.' />
  }
  const respond = (card, accept) => answer.mutate({ userId: card.id, accept }, {
    onSuccess: () => toast(accept ? `${card.lastFirstName ?? card.userName} đã theo dõi bạn` : 'Đã từ chối yêu cầu'),
    onError: (error) => toast(errorMessage(error), { tone: 'danger' }),
  })
  return (
    <ul aria-label='Yêu cầu theo dõi' className='m-0 list-none divide-y divide-line p-0'>
      {cards.map((card) => {
        const name = card.lastFirstName ?? card.userName
        return (
          <li key={card.id} className='flex flex-wrap items-center gap-3 py-3'>
            <Link to={`/app/users/${card.id}`} className='flex min-w-0 flex-1 items-center gap-3 text-ink no-underline'>
              <Avatar src={card.avatar} name={name} />
              <span className='min-w-0'>
                <span className='block truncate text-sm font-semibold'>{name}</span>
                <span className='block truncate text-xs text-muted'>@{card.userName} · {card.followerCount} người theo dõi</span>
              </span>
            </Link>
            <div className='flex gap-2'>
              <Button size='sm' onClick={() => respond(card, true)} aria-label={`Chấp nhận ${name}`}>Chấp nhận</Button>
              <Button size='sm' variant='secondary' onClick={() => respond(card, false)} aria-label={`Từ chối ${name}`}>Từ chối</Button>
            </div>
          </li>
        )
      })}
      <More query={query} />
    </ul>
  )
}

/** Thông báo: everything that happened to you, and follow requests to approve when your account is private. */
const NotificationsPage = () => {
  const { connected } = useRealtime()
  const [searchParams, setSearchParams] = useSearchParams()
  const tab = searchParams.get('tab') === 'requests' ? 'requests' : 'all'
  const requests = useFollowRequests()
  const pending = requests.data?.pages[0]?.items.length ?? 0
  return (
    <div className='mx-auto flex w-full max-w-2xl flex-col gap-5 p-4 sm:p-6 lg:p-8'>
      <PageHeader title='Thông báo'
        actions={(
          <span className='inline-flex items-center gap-1.5 text-xs text-muted' title={connected ? 'Thông báo mới hiện ngay' : 'Đang kết nối lại; vẫn kiểm tra mỗi phút'}>
            {connected ? <Wifi className='size-4 text-success' aria-hidden /> : <WifiOff className='size-4' aria-hidden />}
            {connected ? 'Trực tiếp' : 'Đang kết nối lại'}
          </span>
        )} />
      <Tabs id='notifications' label='Loại thông báo' value={tab} className='self-start'
        tabs={[{ value: 'all', label: 'Tất cả' }, { value: 'requests', label: 'Yêu cầu theo dõi', count: pending || undefined }]}
        onChange={(value) => setSearchParams(value === 'all' ? {} : { tab: value }, { replace: true })} />
      <TabPanel tabsId='notifications' value={tab} className='focus:outline-none'>
        {tab === 'all' ? <AllNotifications /> : <FollowRequests />}
      </TabPanel>
    </div>
  )
}

export default NotificationsPage
