import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Bookmark, Heart, LayoutGrid, List, Search } from 'lucide-react'

import { errorMessage } from '../../api/client'
import { useCatalogFacets, useCatalogPages } from '../../api/queries'
import { useDebouncedValue } from '../../hooks/useDebouncedValue'
import { useMediaQuery } from '../../hooks/useMediaQuery'
import { Aside } from '../../layout/Aside'
import { PageHeader } from '../../layout/PageHeader'
import { Button, Card, Chip, EmptyState, ErrorState, Input, Modal, Select, Skeleton, cn, useToast } from '../../ui'
import { AddToPlanModal } from './AddToPlanModal'
import { CatalogCard } from './CatalogCard'
import { SORTS } from './catalogConfig'
import { DetailPanel } from './DetailPanel'

const PAGE_SIZE = 12

/** Filters live in the URL (?type=Salad&cal=UNDER_300&selected=…), so a filtered view can be shared or bookmarked. */
const useLibraryParams = (config) => {
  const [searchParams, setSearchParams] = useSearchParams()
  const get = (key) => searchParams.get(key) ?? undefined

  const set = (changes, { replace = true } = {}) => setSearchParams((current) => {
    const next = new URLSearchParams(current)
    Object.entries(changes).forEach(([key, value]) => {
      if (value == null || value === '' || value === false) next.delete(key)
      else next.set(key, value)
    })
    return next
  }, { replace })

  const calorie = config.calories.find((range) => range.key === get('cal'))
  const filters = {
    q: get('q'),
    liked: get('liked') === 'true' || undefined,
    saved: get('saved') === 'true' || undefined,
    minCalo: calorie?.minCalo,
    maxCalo: calorie?.maxCalo,
  }
  ;[...config.groups, ...config.selects].forEach(({ param }) => { filters[param] = get(param) })

  return { get, set, filters, sort: get('sort') ?? (filters.q ? undefined : 'NEWEST') }
}

/** Two cards a row on phones; from sm up cards are at least 12rem wide, so the grid gets as many columns as the
 * space beside the panels allows. */
const GRID = 'grid grid-cols-2 gap-3 sm:gap-4 sm:[grid-template-columns:repeat(auto-fill,minmax(12rem,1fr))]'

const GridSkeleton = ({ view }) => (
  <div className={view === 'list' ? 'flex flex-col gap-3' : GRID} aria-label='Đang tải'>
    {Array.from({ length: 6 }, (_, i) => (view === 'list'
      ? <Skeleton key={i} className='h-[88px] rounded-card' />
      : (
        <Card key={i} className='flex flex-col gap-3 p-2.5'>
          <Skeleton className='aspect-[3/2] rounded-xl' />
          <div className='flex flex-col gap-2 px-1 pb-1'><Skeleton className='h-4 w-2/3' /><Skeleton className='h-3 w-full' /><Skeleton className='h-5 w-1/3' /></div>
        </Card>
      )))}
  </div>
)

const ChipGroup = ({ label, children }) => (
  <div className='flex flex-wrap items-center gap-2' role='group' aria-label={label}>
    <span className='w-16 shrink-0 text-xs font-medium text-muted sm:w-20'>{label}</span>
    {children}
  </div>
)

/**
 * Master–detail library for foods or exercises: search, filter chips with counts, sort, grid or list,
 * "Xem thêm" paging, and the selected item's detail in the right panel (a bottom sheet on smaller screens).
 */
const LibraryPage = ({ config }) => {
  const toast = useToast()
  const wide = useMediaQuery('(min-width: 80rem)')
  const { get, set, filters, sort } = useLibraryParams(config)
  const view = get('view') === 'list' ? 'list' : 'grid'
  const selected = get('selected')

  // The search box updates the URL only after typing pauses.
  const [query, setQuery] = useState(filters.q ?? '')
  const [adding, setAdding] = useState(null)
  const debounced = useDebouncedValue(query.trim())
  useEffect(() => {
    if (debounced !== (filters.q ?? '')) set({ q: debounced })
  }, [debounced]) // eslint-disable-line react-hooks/exhaustive-deps

  const list = useCatalogPages(config.kind, { ...filters, sort }, PAGE_SIZE)
  const facets = useCatalogFacets(config.kind, filters)
  const items = list.data?.pages.flatMap((page) => page.items) ?? []
  const total = list.data?.pages[0]?.totalItems

  const hasFilters = Object.values(filters).some((value) => value != null)
  const clearAll = () => {
    setQuery('')
    set(Object.fromEntries(['q', 'liked', 'saved', 'cal', ...config.groups.map((g) => g.param), ...config.selects.map((s) => s.param)].map((k) => [k, null])))
  }
  const select = (id) => set({ selected: id }, { replace: false })
  const closeDetail = () => set({ selected: null })
  const reactionError = (error) => toast(errorMessage(error), { tone: 'danger' })
  const count = (facet, value) => facets.data?.[facet]?.find((entry) => entry.value === value)?.count ?? 0

  const detail = selected && (
    <DetailPanel key={selected} config={config} id={selected} onClose={closeDetail} showClose={wide} />
  )

  return (
    <div className='mx-auto flex max-w-6xl flex-col gap-5 p-4 sm:p-6 lg:p-8'>
      <PageHeader title={config.title}
        description={total != null ? `${total} ${config.noun}${hasFilters ? ' khớp bộ lọc' : ' trong thư viện'}` : `Thư viện ${config.noun}`}
        actions={(
          <div className='inline-flex rounded-xl bg-surface-2 p-1' role='group' aria-label='Kiểu hiển thị'>
            {[['grid', 'Lưới', LayoutGrid], ['list', 'Danh sách', List]].map(([value, label, Icon]) => (
              <button key={value} type='button' aria-pressed={view === value} title={label}
                onClick={() => set({ view: value === 'grid' ? null : value })}
                className={cn('inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-sm font-medium',
                  view === value ? 'bg-surface text-ink shadow-card' : 'text-muted hover:text-ink')}>
                <Icon className='size-4' aria-hidden /><span className='hidden sm:inline'>{label}</span>
              </button>
            ))}
          </div>
        )} />

      <div className='flex flex-col gap-3 sm:flex-row sm:items-center'>
        <Input icon={Search} type='search' placeholder={config.searchHint} aria-label={`Tìm ${config.noun}`}
          value={query} onChange={(e) => setQuery(e.target.value)} className='sm:flex-1' />
        <div className='grid grid-cols-2 gap-3 sm:flex'>
          {config.selects.map(({ param, facet, label, all }) => (
            <Select key={param} aria-label={label} value={filters[param] ?? ''} onChange={(e) => set({ [param]: e.target.value })} className='sm:w-48'>
              <option value=''>{all}</option>
              {facets.data?.[facet]?.map(({ value, count: n }) => <option key={value} value={value}>{value} ({n})</option>)}
            </Select>
          ))}
          <Select aria-label='Sắp xếp' value={sort ?? 'RELEVANCE'} onChange={(e) => set({ sort: e.target.value })}
            className={cn('sm:w-48', config.selects.length === 0 && 'col-span-2')}>
            {filters.q && <option value='RELEVANCE'>Liên quan nhất</option>}
            {SORTS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </Select>
        </div>
      </div>

      <div className='flex flex-col gap-2.5'>
        {config.groups.map(({ param, facet, label }) => (
          <ChipGroup key={param} label={label}>
            <Chip selected={!filters[param]} onClick={() => set({ [param]: null })}
              count={facets.data?.[facet]?.reduce((sum, entry) => sum + entry.count, 0)}>Tất cả</Chip>
            {facets.data?.[facet]?.map(({ value }) => (
              <Chip key={value} selected={filters[param] === value} count={count(facet, value)}
                onClick={() => set({ [param]: filters[param] === value ? null : value })}>{value}</Chip>
            ))}
            {facets.isPending && <Skeleton className='h-8 w-40 rounded-full' />}
          </ChipGroup>
        ))}
        <ChipGroup label='Calo'>
          <Chip selected={!get('cal')} onClick={() => set({ cal: null })}
            count={facets.data?.calories.reduce((sum, range) => sum + range.count, 0)}>Tất cả</Chip>
          {config.calories.map(({ key, label }) => (
            <Chip key={key} selected={get('cal') === key} count={facets.data?.calories.find((c) => c.key === key)?.count}
              onClick={() => set({ cal: get('cal') === key ? null : key })}>{label}</Chip>
          ))}
        </ChipGroup>
        <ChipGroup label='Của tôi'>
          <Chip selected={Boolean(filters.liked)} onClick={() => set({ liked: !filters.liked })}>
            <Heart className='size-3.5' aria-hidden />Đã thích
          </Chip>
          <Chip selected={Boolean(filters.saved)} onClick={() => set({ saved: !filters.saved })}>
            <Bookmark className='size-3.5' aria-hidden />Đã lưu
          </Chip>
          {hasFilters && <Button variant='ghost' size='sm' onClick={clearAll}>Xoá bộ lọc</Button>}
        </ChipGroup>
      </div>

      {list.isPending && <GridSkeleton view={view} />}
      {list.isError && <ErrorState error={errorMessage(list.error)} onRetry={() => list.refetch()} />}
      {list.data && items.length === 0 && (
        <EmptyState icon={config.icon} title={`Không có ${config.noun} phù hợp`}
          description={filters.liked || filters.saved ? `Bạn chưa thích hoặc lưu ${config.noun} nào khớp bộ lọc.` : 'Thử từ khoá khác hoặc bỏ bớt bộ lọc.'}
          action={hasFilters && <Button variant='secondary' size='sm' onClick={clearAll}>Xoá bộ lọc</Button>} />
      )}
      {items.length > 0 && (
        <div className={cn(
          view === 'list' ? 'flex flex-col gap-3' : GRID,
          list.isPlaceholderData && 'opacity-60 transition-opacity',
        )}>
          {items.map((item) => (
            <CatalogCard key={item.id} config={config} item={item} view={view} selected={item.id === selected}
              onSelect={select} onAdd={setAdding} onReactionError={reactionError} />
          ))}
        </div>
      )}
      {list.hasNextPage && (
        <Button variant='secondary' className='self-center' loading={list.isFetchingNextPage} onClick={() => list.fetchNextPage()}>
          Xem thêm ({total - items.length} còn lại)
        </Button>
      )}

      {wide ? (
        <Aside>
          {detail || (
            <EmptyState icon={config.icon} title={`Chọn một ${config.noun}`}
              description='Chi tiết, nguyên liệu và nút thêm vào kế hoạch sẽ hiện ở đây.' className='mt-2' />
          )}
        </Aside>
      ) : (
        <Modal open={Boolean(selected)} onClose={closeDetail} variant='sheet' title={`Chi tiết ${config.noun}`}>
          {detail}
        </Modal>
      )}
      {adding && <AddToPlanModal config={config} item={adding} open onClose={() => setAdding(null)} />}
    </div>
  )
}

export default LibraryPage
