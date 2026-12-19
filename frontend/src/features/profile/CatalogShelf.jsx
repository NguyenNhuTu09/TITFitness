import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { errorMessage } from '../../api/client'
import { useCatalogPages } from '../../api/queries'
import { Button, EmptyState, ErrorState, Skeleton, Tabs, useToast } from '../../ui'
import { CatalogCard } from '../library/CatalogCard'
import { catalogConfig } from '../library/catalogConfig'

const KINDS = [
  { value: 'food', label: 'Món ăn' },
  { value: 'exercise', label: 'Bài tập' },
]

/**
 * Foods or exercises matching `params` (e.g. { author } or { liked: true }), as library cards.
 * Opening a card shows it in the library.
 */
export const CatalogShelf = ({ id, params, empty }) => {
  const navigate = useNavigate()
  const toast = useToast()
  const [kind, setKind] = useState('food')
  const config = catalogConfig[kind]
  const list = useCatalogPages(kind, params, 9)
  const items = list.data?.pages.flatMap((page) => page.items) ?? []
  const total = list.data?.pages[0]?.totalItems

  return (
    <div className='flex flex-col gap-4'>
      <Tabs id={id} label='Loại' value={kind} onChange={setKind} className='self-start'
        tabs={KINDS.map((k) => ({ ...k, count: k.value === kind ? total : undefined }))} />
      {list.isPending && (
        <div className='grid grid-cols-2 gap-3 sm:gap-4 sm:[grid-template-columns:repeat(auto-fill,minmax(12rem,1fr))]'>{[0, 1, 2].map((i) => <Skeleton key={i} className='h-72 rounded-card' />)}</div>
      )}
      {list.isError && <ErrorState error={errorMessage(list.error)} onRetry={() => list.refetch()} />}
      {list.isSuccess && items.length === 0 && <EmptyState icon={config.icon} {...empty(config)} />}
      {items.length > 0 && (
        <div className='grid grid-cols-2 gap-3 sm:gap-4 sm:[grid-template-columns:repeat(auto-fill,minmax(12rem,1fr))]'>
          {items.map((item) => (
            <CatalogCard key={item.id} config={config} item={item} view='grid' selected={false}
              onSelect={(itemId) => navigate(`${config.path}?selected=${itemId}`)}
              onReactionError={(error) => toast(errorMessage(error), { tone: 'danger' })} />
          ))}
        </div>
      )}
      {list.hasNextPage && (
        <Button variant='secondary' className='self-center' loading={list.isFetchingNextPage} onClick={() => list.fetchNextPage()}>Xem thêm</Button>
      )}
    </div>
  )
}
