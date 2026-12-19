import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { CalendarPlus, Plus } from 'lucide-react'

import { errorMessage } from '../../api/client'
import { useMyPlans } from '../../api/queries'
import { PageHeader } from '../../layout/PageHeader'
import { Button, Card, EmptyState, ErrorState, Skeleton, Tabs } from '../../ui'
import { planPhase } from '../../lib/dates'
import { PlanCard } from './PlanCard'
import { PlanFormModal } from './PlanFormModal'

const PHASE_ORDER = { current: 0, upcoming: 1, past: 2 }

/** Plans going on today first, then upcoming ones, then past ones (newest first). */
const byRelevance = (a, b) =>
  PHASE_ORDER[planPhase(a)] - PHASE_ORDER[planPhase(b)] || b.dayStart.localeCompare(a.dayStart)

const FILTERS = [
  { value: 'IN_PROGRESS', label: 'Đang thực hiện' },
  { value: 'COMPLETED', label: 'Đã hoàn thành' },
  { value: 'ALL', label: 'Tất cả' },
]

const PlansPage = () => {
  const navigate = useNavigate()
  const plans = useMyPlans()
  const [searchParams, setSearchParams] = useSearchParams()
  const [creatingNow, setCreating] = useState(false)
  // "Kế hoạch mới" links elsewhere open the form with ?new=1.
  const creating = creatingNow || searchParams.get('new') === '1'
  const filter = searchParams.get('status') ?? 'IN_PROGRESS'

  const all = plans.data ?? []
  const shown = all.filter((plan) => filter === 'ALL' || plan.status === filter).sort(byRelevance)
  const count = (value) => all.filter((plan) => value === 'ALL' || plan.status === value).length

  const closeCreate = () => {
    setCreating(false)
    if (searchParams.has('new')) setSearchParams((current) => { current.delete('new'); return current }, { replace: true })
  }

  return (
    <div className='mx-auto flex max-w-6xl flex-col gap-5 p-4 sm:p-6 lg:p-8'>
      <PageHeader title='Kế hoạch' description='Lên thực đơn và lịch tập theo tuần, rồi tick từng mục khi xong.'
        actions={<Button onClick={() => setCreating(true)}><Plus className='size-4' aria-hidden />Tạo kế hoạch</Button>} />

      {all.length > 0 && (
        <Tabs id='plan-filter' label='Lọc kế hoạch' value={filter} className='self-start'
          tabs={FILTERS.map((f) => ({ ...f, count: count(f.value) }))}
          onChange={(value) => setSearchParams(value === 'IN_PROGRESS' ? {} : { status: value }, { replace: true })} />
      )}

      {plans.isPending && (
        <div className='grid gap-4 sm:grid-cols-2 xl:grid-cols-3' aria-label='Đang tải'>
          {Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className='h-52 rounded-card' />)}
        </div>
      )}
      {plans.isError && <ErrorState error={errorMessage(plans.error)} onRetry={() => plans.refetch()} />}

      {plans.isSuccess && all.length === 0 && (
        <EmptyState icon={CalendarPlus} title='Bắt đầu kế hoạch đầu tiên'
          description='Một kế hoạch gồm các ngày; mỗi ngày bạn thêm bữa ăn và bài tập, rồi tick khi đã làm. Calo được tính tự động.'
          action={<Button onClick={() => setCreating(true)}><Plus className='size-4' aria-hidden />Tạo kế hoạch</Button>} />
      )}

      {plans.isSuccess && all.length > 0 && (
        <div className='grid gap-4 sm:grid-cols-2 xl:grid-cols-3'>
          {shown.map((plan) => <PlanCard key={plan.id} plan={plan} />)}
          <Card as='button' type='button' onClick={() => setCreating(true)}
            className='flex min-h-52 flex-col items-center justify-center gap-2 border-dashed bg-transparent text-muted shadow-none transition hover:border-accent-strong/50 hover:text-ink'>
            <span className='grid size-10 place-items-center rounded-full bg-surface-2'><Plus className='size-5' aria-hidden /></span>
            <span className='font-medium'>Tạo kế hoạch mới</span>
            {shown.length === 0 && <span className='text-sm'>Không có kế hoạch nào ở mục này</span>}
          </Card>
        </div>
      )}

      <PlanFormModal open={creating} onClose={closeCreate}
        onCreated={(plan) => { closeCreate(); navigate(`/app/plans/${plan.id}`) }} />
    </div>
  )
}

export default PlansPage
