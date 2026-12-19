import { useState } from 'react'
import { Bar, BarChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { BarChart3, Table2 } from 'lucide-react'
import { useTheme } from '../../theme/useTheme'
import { shortDate, todayIso, weekday } from '../../lib/dates'
import { formatNumber, formatSigned } from '../../lib/format'
import { Card, CardHeader, Skeleton, cn } from '../../ui'
import { CHART_COLORS } from './chartColors'

const shortWeekday = (iso) => (iso === todayIso() ? 'Hôm nay' : weekday(iso).replace('Thứ ', 'T').replace('Chủ nhật', 'CN'))

const ChartTooltip = ({ active, payload, colors, target }) => {
  if (!active || !payload?.length) return null
  const day = payload[0].payload
  return (
    <div className='rounded-xl border border-line bg-surface px-3 py-2 text-xs text-ink shadow-card'>
      <p className='mb-1 font-semibold'>{weekday(day.date)}, {shortDate(day.date)}</p>
      {[['Nạp', day.caloIn, colors.in], ['Đốt', day.caloOut, colors.out]].map(([label, value, color]) => (
        <p key={label} className='flex items-center gap-2'>
          <span className='size-2.5 rounded-sm' style={{ background: color }} aria-hidden />
          <span className='text-muted'>{label}</span>
          <span className='ml-auto pl-4 font-semibold tabular-nums'>{formatNumber(value)} kcal</span>
        </p>
      ))}
      {target != null && day.caloIn > 0 && (
        <p className='mt-1 text-muted'>So với mục tiêu: {formatSigned(day.caloIn - target, 0)} kcal</p>
      )}
    </div>
  )
}

const Legend = ({ colors, target }) => (
  <ul className='flex list-none flex-wrap items-center gap-x-4 gap-y-1 pl-0 text-xs text-muted'>
    <li className='flex items-center gap-1.5'><span className='size-2.5 rounded-sm' style={{ background: colors.in }} aria-hidden />Calo nạp</li>
    <li className='flex items-center gap-1.5'><span className='size-2.5 rounded-sm' style={{ background: colors.out }} aria-hidden />Calo đốt</li>
    {target != null && (
      <li className='flex items-center gap-1.5'>
        <span className='w-4 border-t-2 border-dashed' style={{ borderColor: colors.target }} aria-hidden />Mục tiêu {formatNumber(target)}
      </li>
    )}
  </ul>
)

const DaysTable = ({ days }) => (
  <div className='overflow-x-auto'>
    <table className='w-full text-sm'>
      <thead>
        <tr className='border-b border-line text-left text-xs text-muted'>
          <th className='py-2 font-medium'>Ngày</th>
          <th className='py-2 text-right font-medium'>Nạp</th>
          <th className='py-2 text-right font-medium'>Đốt</th>
          <th className='py-2 text-right font-medium'>Xong</th>
          <th className='py-2 text-right font-medium'>Cân nặng</th>
        </tr>
      </thead>
      <tbody className='tabular-nums'>
        {days.map((day) => (
          <tr key={day.date} className='border-b border-line last:border-0'>
            <td className='py-2'>{weekday(day.date)}, {shortDate(day.date)}</td>
            <td className='py-2 text-right'>{formatNumber(day.caloIn)}</td>
            <td className='py-2 text-right'>{formatNumber(day.caloOut)}</td>
            <td className='py-2 text-right'>{day.itemCount ? `${day.doneCount}/${day.itemCount}` : '—'}</td>
            <td className='py-2 text-right'>{day.weightKg ? `${formatNumber(day.weightKg, 1)} kg` : '—'}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
)

const SummaryItem = ({ label, value, hint }) => (
  <div className='min-w-0'>
    <p className='text-xs text-muted'>{label}</p>
    <p className='mt-0.5 text-lg font-semibold tabular-nums text-ink'>{value}</p>
    {hint && <p className='text-xs text-muted'>{hint}</p>}
  </div>
)

/** Calories in and out over the last seven days (bars, or a table), with the week's summary below. */
export const WeekChart = ({ range }) => {
  const { resolved } = useTheme()
  const [view, setView] = useState('chart')
  const colors = CHART_COLORS[resolved] ?? CHART_COLORS.light

  if (!range) return <Skeleton className='h-96 rounded-card' />
  const { days, summary, target } = range
  const data = days.map((day) => ({ ...day, label: shortWeekday(day.date) }))

  return (
    <Card>
      <CardHeader title='7 ngày qua' description='Calo nạp và đốt mỗi ngày, theo các mục đã tick'
        action={(
          <div className='inline-flex rounded-xl bg-surface-2 p-1' role='group' aria-label='Kiểu hiển thị'>
            {[['chart', 'Biểu đồ', BarChart3], ['table', 'Bảng', Table2]].map(([value, label, Icon]) => (
              <button key={value} type='button' aria-pressed={view === value} title={label} onClick={() => setView(value)}
                className={cn('inline-flex h-7 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium',
                  view === value ? 'bg-surface text-ink shadow-card' : 'text-muted hover:text-ink')}>
                <Icon className='size-3.5' aria-hidden /><span className='hidden sm:inline'>{label}</span>
              </button>
            ))}
          </div>
        )} />
      <div className='flex flex-col gap-4 p-5'>
        {view === 'chart' ? (
          <>
            <Legend colors={colors} target={target} />
            <div className='h-60' role='img' aria-label='Biểu đồ cột calo nạp và đốt 7 ngày qua; chọn Bảng để xem số liệu'>
              <ResponsiveContainer width='100%' height='100%'>
                <BarChart data={data} barGap={2} barCategoryGap='28%' margin={{ top: 8, right: 4, bottom: 0, left: 0 }}>
                  <CartesianGrid vertical={false} stroke={colors.grid} />
                  <XAxis dataKey='label' tickLine={false} axisLine={false} tick={{ fill: colors.axis, fontSize: 12 }} />
                  <YAxis tickLine={false} axisLine={false} width={48} tick={{ fill: colors.axis, fontSize: 12 }}
                    tickFormatter={(value) => formatNumber(value)} />
                  <Tooltip cursor={{ fill: colors.cursor }} content={<ChartTooltip colors={colors} target={target} />} />
                  {target != null && <ReferenceLine y={target} stroke={colors.target} strokeDasharray='4 4' strokeOpacity={0.6} ifOverflow='extendDomain' />}
                  <Bar dataKey='caloIn' name='Calo nạp' fill={colors.in} radius={[4, 4, 0, 0]} maxBarSize={22} />
                  <Bar dataKey='caloOut' name='Calo đốt' fill={colors.out} radius={[4, 4, 0, 0]} maxBarSize={22} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </>
        ) : <DaysTable days={days} />}

        <div className='grid grid-cols-2 gap-4 border-t border-line pt-4 sm:grid-cols-4'>
          <SummaryItem label='Hoàn thành' value={`${summary.completionRate}%`} hint={`${summary.doneCount}/${summary.itemCount} mục`} />
          <SummaryItem label='Ngày hoạt động' value={`${summary.activeDays}/${days.length}`}
            hint={target != null ? `${summary.daysOnTarget} ngày sát mục tiêu` : null} />
          <SummaryItem label='Tập luyện' value={`${summary.workoutMinutes} phút`} hint={`${summary.workoutsDone} buổi`} />
          <SummaryItem label='Nạp trung bình' value={summary.avgCaloIn == null ? '—' : `${formatNumber(summary.avgCaloIn)}`}
            hint={summary.avgCaloIn == null ? null : 'kcal mỗi ngày có ăn'} />
        </div>
      </div>
    </Card>
  )
}
