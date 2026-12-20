import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Lock, MoreHorizontal, Search, UserMinus, Users } from 'lucide-react'
import { errorMessage } from '../../api/client'
import { useFollowList, useRemoveFollower } from '../../api/queries'
import { useAuth } from '../../Context/useAuth'
import { useDebouncedValue } from '../../hooks/useDebouncedValue'
import { Avatar, Button, EmptyState, ErrorState, Input, Menu, Modal, Skeleton, StatusBadge, TabPanel, Tabs, useToast } from '../../ui'
import { FollowButton } from './FollowButton'

const LISTS = [
  { value: 'followers', label: 'Người theo dõi' },
  { value: 'following', label: 'Đang theo dõi' },
]

/** One person in a follow list: photo, name, bio, "Theo dõi bạn" and the follow button. */
export const UserRow = ({ card, onOpen, extra, showFollowsYou = true }) => {
  const { user } = useAuth()
  const name = card.lastFirstName ?? card.userName
  return (
    <li className='flex items-center gap-3 py-2.5'>
      <Link to={`/app/users/${card.id}`} onClick={onOpen} className='flex min-w-0 flex-1 items-center gap-3 text-ink no-underline'>
        <Avatar src={card.avatar} name={name} />
        <span className='min-w-0'>
          <span className='flex items-center gap-2'>
            <span className='truncate text-sm font-semibold'>{name}</span>
            {showFollowsYou && card.followsYou && card.id !== user.id && <StatusBadge className='shrink-0'>Theo dõi bạn</StatusBadge>}
          </span>
          <span className='block truncate text-xs text-muted'>@{card.userName} · {card.followerCount} người theo dõi</span>
          {card.bio && <span className='block truncate text-xs text-muted'>{card.bio}</span>}
        </span>
      </Link>
      {card.id !== user.id && (
        <FollowButton size='sm' userId={card.id} name={name} followState={card.followState} followsYou={card.followsYou} />
      )}
      {extra}
    </li>
  )
}

/** Loads the next page when the end of the list scrolls into view; the "Xem thêm" button stays as a fallback. */
const useLoadMoreOnView = (query) => {
  const ref = useRef(null)
  const { hasNextPage, isFetchingNextPage, fetchNextPage } = query
  useEffect(() => {
    const node = ref.current
    if (!node || !hasNextPage || typeof IntersectionObserver === 'undefined') return undefined
    const observer = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting && !isFetchingNextPage) fetchNextPage()
    }, { rootMargin: '120px' })
    observer.observe(node)
    return () => observer.disconnect()
  }, [hasNextPage, isFetchingNextPage, fetchNextPage])
  return ref
}

const FollowList = ({ userId, list, own, name, onNavigate }) => {
  const toast = useToast()
  const [q, setQ] = useState('')
  const search = useDebouncedValue(q.trim(), 300)
  const query = useFollowList(userId, list, search)
  const remove = useRemoveFollower()
  const sentinel = useLoadMoreOnView(query)
  const cards = query.data?.pages.flatMap((page) => page.items) ?? []

  if (query.isError && query.error?.response?.status === 403) {
    return <EmptyState icon={Lock} title='Danh sách đang ẩn' description={`${name} không công khai danh sách này.`} />
  }

  return (
    <div className='flex flex-col gap-2'>
      <Input icon={Search} type='search' value={q} onChange={(event) => setQ(event.target.value)}
        placeholder='Tìm theo tên' aria-label='Tìm theo tên' />
      {query.isPending && <div className='flex flex-col gap-2 py-2'>{[0, 1, 2].map((i) => <Skeleton key={i} className='h-12 rounded-xl' />)}</div>}
      {query.isError && <ErrorState error={errorMessage(query.error)} onRetry={() => query.refetch()} />}
      {query.isSuccess && cards.length === 0 && (
        <EmptyState icon={Users} className='py-8'
          title={search ? 'Không có ai khớp tìm kiếm' : list === 'followers' ? 'Chưa có người theo dõi' : 'Chưa theo dõi ai'} />
      )}
      {cards.length > 0 && (
        <ul className='m-0 max-h-[55dvh] list-none divide-y divide-line overflow-y-auto p-0 pr-1'>
          {cards.map((card) => (
            <UserRow key={card.id} card={card} onOpen={onNavigate} showFollowsYou={!(own && list === 'followers')}
              extra={own && list === 'followers' && (
                <Menu label={`Tuỳ chọn cho ${card.lastFirstName ?? card.userName}`} align='end'
                  items={[{
                    label: 'Xoá khỏi người theo dõi', icon: UserMinus, danger: true,
                    onSelect: () => remove.mutate(card.id, {
                      onSuccess: () => toast(`Đã xoá ${card.lastFirstName ?? card.userName} khỏi người theo dõi`),
                      onError: (error) => toast(errorMessage(error), { tone: 'danger' }),
                    }),
                  }]}
                  trigger={(props) => (
                    <Button {...props} variant='ghost' size='icon-sm' aria-label={`Tuỳ chọn cho ${card.lastFirstName ?? card.userName}`}>
                      <MoreHorizontal className='size-4' aria-hidden />
                    </Button>
                  )} />
              )} />
          ))}
          {query.hasNextPage && (
            <li ref={sentinel} className='flex justify-center py-3'>
              <Button variant='secondary' size='sm' loading={query.isFetchingNextPage} onClick={() => query.fetchNextPage()}>Xem thêm</Button>
            </li>
          )}
        </ul>
      )}
    </div>
  )
}

/**
 * Followers / following of a profile in a dialog, opened from the profile's counts (?list=followers|following).
 * Searchable, loads more as you scroll; on your own followers you can remove someone.
 */
export const FollowListModal = ({ userId, name, own, list, counts, onChangeList, onClose }) => (
  <Modal open={Boolean(list)} onClose={onClose} title={name} className='max-w-md'>
    {list && (
      <>
        <Tabs id='follow-list' label='Danh sách' value={list} onChange={onChangeList} className='self-start'
          tabs={LISTS.map((tab) => ({ ...tab, count: counts?.[tab.value] }))} />
        <TabPanel tabsId='follow-list' value={list} className='focus:outline-none'>
          <FollowList key={list} userId={userId} list={list} own={own} name={name} onNavigate={onClose} />
        </TabPanel>
      </>
    )}
  </Modal>
)
