import { Link } from 'react-router-dom'
import { CalendarDays, Plus } from 'lucide-react'
import { errorMessage } from '../../api/client'
import { useStatsRange, useTodayStats } from '../../api/queries'
import { useAuth } from '../../Context/useAuth'
import { Aside } from '../../layout/Aside'
import { PageHeader } from '../../layout/PageHeader'
import { addDays, todayIso } from '../../lib/dates'
import { Button, ErrorState } from '../../ui'
import { DashboardAside } from './DashboardAside'
import { KpiRow } from './KpiRow'
import { TodayTimeline } from './TodayTimeline'
import { WeekChart } from './WeekChart'
import { firstName, greeting, longDate } from './greeting'

const DashboardPage = () => {
  const { user } = useAuth()
  const today = useTodayStats()
  const to = todayIso()
  const range = useStatsRange(addDays(to, -6), to)
  const failed = today.error ?? range.error

  return (
    <div className='mx-auto flex max-w-5xl flex-col gap-5 p-4 sm:p-6 lg:p-8'>
      <PageHeader title={`${greeting()}, ${firstName(user)}`}
        description={longDate()}
        actions={(
          <>
            <Button as={Link} to='/app/plans' variant='secondary'><CalendarDays className='size-4' aria-hidden />Kế hoạch</Button>
            <Button as={Link} to='/app/menu'><Plus className='size-4' aria-hidden />Thêm món</Button>
          </>
        )} />

      {failed ? (
        <ErrorState error={errorMessage(failed)} onRetry={() => { today.refetch(); range.refetch() }} />
      ) : (
        <>
          <KpiRow today={today.data} profileLink={`/app/user/${user.id}`} />
          <div className='grid gap-5 2xl:grid-cols-2'>
            <TodayTimeline today={today.data} />
            <WeekChart range={range.data} />
          </div>
        </>
      )}

      <Aside>
        <DashboardAside today={today.data} range={range.data} />
      </Aside>
    </div>
  )
}

export default DashboardPage
