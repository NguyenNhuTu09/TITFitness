import { useState } from 'react'
import { ChevronLeft, ChevronRight, Clock, Dumbbell, Flame, Heart, Search } from 'lucide-react'

import { useExercises, useTodayStats } from '../../api/queries'
import { errorMessage } from '../../api/client'
import { useDebouncedValue } from '../../hooks/useDebouncedValue'
import { Aside } from '../../layout/Aside'
import { PageHeader } from '../../layout/PageHeader'
import { EXERCISE_PLACEHOLDER, fallbackTo } from '../../Components/Utils/images'
import { Button, Card, Chip, EmptyState, ErrorState, Input, Select, Skeleton, StatusBadge } from '../../ui'

const DIFFICULTIES = ['Dễ', 'Trung bình', 'Khó']
const DIFFICULTY_TONE = { 'Dễ': 'success', 'Trung bình': 'warning', 'Khó': 'danger' }
const SORTS = [
  ['NEWEST', 'Mới nhất'],
  ['POPULAR', 'Nhiều lượt thích'],
  ['CALORIES_DESC', 'Đốt nhiều calo'],
  ['NAME', 'Tên A–Z'],
]
const PAGE_SIZE = 12

const ExerciseCard = ({ exercise }) => (
  <Card className='flex flex-col overflow-hidden'>
    <img src={exercise.imageExer || EXERCISE_PLACEHOLDER} onError={fallbackTo(EXERCISE_PLACEHOLDER)} alt=''
      className='aspect-[4/3] w-full bg-surface-2 object-cover' loading='lazy' />
    <div className='flex flex-1 flex-col gap-3 p-4'>
      <div className='flex items-start justify-between gap-2'>
        <h2 className='text-base font-semibold leading-snug text-ink'>{exercise.nameExer}</h2>
        {exercise.difficulty && (
          <StatusBadge tone={DIFFICULTY_TONE[exercise.difficulty] ?? 'neutral'}>{exercise.difficulty}</StatusBadge>
        )}
      </div>
      <p className='text-sm text-muted'>{exercise.typeExer}</p>
      <div className='mt-auto flex items-center gap-4 text-sm text-muted'>
        <span className='inline-flex items-center gap-1'><Flame className='size-4' aria-hidden />{exercise.calo} kcal</span>
        <span className='inline-flex items-center gap-1'><Clock className='size-4' aria-hidden />{exercise.time} phút</span>
        <span className='ml-auto inline-flex items-center gap-1' aria-label={`${exercise.likeCount} lượt thích`}>
          <Heart className={exercise.likedByMe ? 'size-4 fill-danger text-danger' : 'size-4'} aria-hidden />{exercise.likeCount}
        </span>
      </div>
    </div>
  </Card>
)

const GridSkeleton = () => (
  <div className='grid gap-4 sm:grid-cols-2 2xl:grid-cols-3' aria-label='Đang tải'>
    {Array.from({ length: 6 }, (_, i) => (
      <Card key={i} className='overflow-hidden'>
        <Skeleton className='aspect-[4/3] rounded-none' />
        <div className='flex flex-col gap-3 p-4'>
          <Skeleton className='h-5 w-2/3' />
          <Skeleton className='h-4 w-1/3' />
          <Skeleton className='h-4 w-1/2' />
        </div>
      </Card>
    ))}
  </div>
)

/** Today's workouts from the user's plans, in the right panel. */
const TodayWorkouts = () => {
  const { data, isPending, isError } = useTodayStats()
  const workouts = data?.items.filter((entry) => entry.item.kind === 'WORKOUT') ?? []
  return (
    <section aria-labelledby='today-workouts' className='flex flex-col gap-3'>
      <h2 id='today-workouts' className='text-sm font-semibold text-ink'>Bài tập hôm nay</h2>
      {isPending && <Skeleton className='h-16' />}
      {isError && <p className='text-sm text-muted'>Không tải được kế hoạch hôm nay.</p>}
      {data && workouts.length === 0 && <p className='text-sm text-muted'>Hôm nay không có bài tập nào trong kế hoạch.</p>}
      {workouts.map(({ item, planName }) => (
        <div key={item.id} className='flex items-center gap-3 rounded-xl border border-line p-3'>
          <div className='grid size-9 place-items-center rounded-lg bg-surface-2 text-muted'><Dumbbell className='size-4' aria-hidden /></div>
          <div className='min-w-0 flex-1'>
            <p className='truncate text-sm font-medium text-ink'>{item.name}</p>
            <p className='truncate text-xs text-muted'>{item.time?.slice(0, 5) ?? 'Chưa đặt giờ'} · {item.minutes} phút · {planName}</p>
          </div>
          <StatusBadge tone={item.done ? 'success' : 'neutral'}>{item.done ? 'Đã xong' : 'Chưa tập'}</StatusBadge>
        </div>
      ))}
      {data && (
        <p className='text-sm text-muted'>
          Chuỗi ngày tập: <span className='font-semibold text-ink'>{data.streak.current} ngày</span>
        </p>
      )}
    </section>
  )
}

const ExercisesPage = () => {
  const [query, setQuery] = useState('')
  const [difficulty, setDifficulty] = useState(null)
  const [sort, setSort] = useState('NEWEST')
  const [page, setPage] = useState(0)
  const q = useDebouncedValue(query.trim())

  const params = { q: q || undefined, difficulty: difficulty ?? undefined, sort: q ? undefined : sort, page, size: PAGE_SIZE }
  const { data, isPending, isError, error, refetch, isPlaceholderData } = useExercises(params)

  const changeFilter = (apply) => { apply(); setPage(0) }
  const clearFilters = () => changeFilter(() => { setQuery(''); setDifficulty(null) })

  return (
    <div className='mx-auto flex max-w-6xl flex-col gap-6 p-4 sm:p-6 lg:p-8'>
      <PageHeader title='Bài tập' description={data ? `${data.totalItems} bài tập trong thư viện` : 'Thư viện bài tập'} />

      <div className='flex flex-col gap-3 sm:flex-row sm:items-center'>
        <Input icon={Search} type='search' placeholder='Tìm bài tập, ví dụ: squat' aria-label='Tìm bài tập'
          value={query} onChange={(e) => changeFilter(() => setQuery(e.target.value))} className='sm:flex-1' />
        <Select aria-label='Sắp xếp' value={sort} disabled={Boolean(q)} title={q ? 'Đang xếp theo độ liên quan' : undefined}
          onChange={(e) => changeFilter(() => setSort(e.target.value))} className='sm:w-52'>
          {SORTS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </Select>
      </div>

      <div className='flex flex-wrap gap-2' role='group' aria-label='Lọc theo độ khó'>
        <Chip selected={difficulty === null} onClick={() => changeFilter(() => setDifficulty(null))}>Tất cả</Chip>
        {DIFFICULTIES.map((level) => (
          <Chip key={level} selected={difficulty === level} onClick={() => changeFilter(() => setDifficulty(level))}>{level}</Chip>
        ))}
      </div>

      {isPending && <GridSkeleton />}
      {isError && <ErrorState error={errorMessage(error)} onRetry={() => refetch()} />}
      {data && data.items.length === 0 && (
        <EmptyState icon={Dumbbell} title='Không có bài tập phù hợp'
          description='Thử từ khoá khác hoặc bỏ bớt bộ lọc.'
          action={<Button variant='secondary' size='sm' onClick={clearFilters}>Xoá bộ lọc</Button>} />
      )}
      {data && data.items.length > 0 && (
        <>
          <div className={`grid gap-4 transition-opacity sm:grid-cols-2 2xl:grid-cols-3 ${isPlaceholderData ? 'opacity-60' : ''}`}>
            {data.items.map((exercise) => <ExerciseCard key={exercise.id} exercise={exercise} />)}
          </div>
          {data.totalPages > 1 && (
            <nav aria-label='Phân trang' className='flex items-center justify-center gap-3'>
              <Button variant='secondary' size='sm' disabled={page === 0} onClick={() => setPage((p) => p - 1)}>
                <ChevronLeft className='size-4' aria-hidden />Trước
              </Button>
              <span className='text-sm text-muted tabular-nums'>Trang {page + 1}/{data.totalPages}</span>
              <Button variant='secondary' size='sm' disabled={!data.hasNext || isPlaceholderData} onClick={() => setPage((p) => p + 1)}>
                Sau<ChevronRight className='size-4' aria-hidden />
              </Button>
            </nav>
          )}
        </>
      )}

      <Aside><TodayWorkouts /></Aside>
    </div>
  )
}

export default ExercisesPage
