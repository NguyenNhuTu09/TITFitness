import { useState } from 'react'
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Scale, Trash2 } from 'lucide-react'
import { errorMessage } from '../../api/client'
import { useBodyLogs, useDeleteBodyLog, useLogWeight } from '../../api/queries'
import { addDays, shortDate, todayIso, weekday } from '../../lib/dates'
import { formatNumber, formatSigned } from '../../lib/format'
import { useTheme } from '../../theme/useTheme'
import { Button, Card, CardHeader, Chip, EmptyState, Input, Skeleton, useToast } from '../../ui'
import { CHART_COLORS } from '../dashboard/chartColors'

const RANGES = [
  { days: 30, label: '30 ngày' },
  { days: 90, label: '3 tháng' },
  { days: 365, label: '1 năm' },
]

const ChartTooltip = ({ active, payload }) => {
  if (!active || !payload?.length) return null
  const log = payload[0].payload
  return (
    <div className='rounded-xl border border-line bg-surface px-3 py-2 text-xs text-ink shadow-card'>
      <p className='font-semibold'>{weekday(log.date)}, {shortDate(log.date)}</p>
      <p className='tabular-nums'>{formatNumber(log.weightKg, 1)} kg</p>
    </div>
  )
}

/** Weight over time with the change over the period, a quick log form and the latest entries. */
export const WeightCard = () => {
  const toast = useToast()
  const { resolved } = useTheme()
  const colors = CHART_COLORS[resolved] ?? CHART_COLORS.light
  const [days, setDays] = useState(90)
  const [value, setValue] = useState('')
  const to = todayIso()
  const logs = useBodyLogs(addDays(to, -(days - 1)), to)
  const log = useLogWeight()
  const remove = useDeleteBodyLog()

  const entries = logs.data ?? []
  const change = entries.length > 1 ? entries.at(-1).weightKg - entries[0].weightKg : null
  const weights = entries.map((entry) => entry.weightKg)
  const domain = weights.length ? [Math.floor(Math.min(...weights) - 1), Math.ceil(Math.max(...weights) + 1)] : [0, 1]

  const submit = (event) => {
    event.preventDefault()
    log.mutate(Number(value), {
      onSuccess: () => { setValue(''); toast('Đã ghi cân nặng hôm nay') },
      onError: (error) => toast(errorMessage(error), { tone: 'danger' }),
    })
  }

  return (
    <Card>
      <CardHeader title='Cân nặng'
        description={change == null ? 'Ghi cân thường xuyên để thấy xu hướng' : `${formatSigned(change)} kg trong ${RANGES.find((r) => r.days === days).label}`}
        action={(
          <div className='flex gap-1' role='group' aria-label='Khoảng thời gian'>
            {RANGES.map((range) => (
              <Chip key={range.days} selected={days === range.days} onClick={() => setDays(range.days)} className='h-7 px-2.5 text-xs'>{range.label}</Chip>
            ))}
          </div>
        )} />
      <div className='flex flex-col gap-4 p-5'>
        {logs.isPending ? <Skeleton className='h-52' /> : entries.length === 0 ? (
          <EmptyState icon={Scale} title='Chưa có lần ghi cân nào' description='Ghi cân nặng hôm nay bên dưới để bắt đầu biểu đồ.' />
        ) : (
          <div className='h-52' role='img' aria-label={`Biểu đồ cân nặng, từ ${formatNumber(entries[0].weightKg, 1)} kg đến ${formatNumber(entries.at(-1).weightKg, 1)} kg`}>
            <ResponsiveContainer width='100%' height='100%'>
              <LineChart data={entries} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                <CartesianGrid vertical={false} stroke={colors.grid} />
                <XAxis dataKey='date' tickFormatter={shortDate} tickLine={false} axisLine={false} minTickGap={24}
                  tick={{ fill: colors.axis, fontSize: 12 }} />
                <YAxis domain={domain} width={36} tickLine={false} axisLine={false} allowDecimals={false}
                  tick={{ fill: colors.axis, fontSize: 12 }} />
                <Tooltip content={<ChartTooltip />} cursor={{ stroke: colors.grid }} />
                <Line type='monotone' dataKey='weightKg' animationDuration={500} stroke={colors.in} strokeWidth={2}
                  dot={entries.length <= 31 ? { r: 3, fill: colors.in, strokeWidth: 0 } : false} activeDot={{ r: 5 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}

        <form onSubmit={submit} className='flex gap-2'>
          <Input type='number' inputMode='decimal' step='0.1' min={25} max={350} required value={value}
            onChange={(e) => setValue(e.target.value)} aria-label='Cân nặng hôm nay (kg)' placeholder='Cân nặng hôm nay (kg)' className='flex-1' />
          <Button type='submit' variant='secondary' loading={log.isPending}>Ghi</Button>
        </form>

        {entries.length > 0 && (
          <ul className='flex list-none flex-col divide-y divide-line pl-0 text-sm'>
            {entries.slice(-5).reverse().map((entry) => (
              <li key={entry.id} className='flex items-center justify-between gap-3 py-2'>
                <span className='text-muted'>{weekday(entry.date)}, {shortDate(entry.date)}/{entry.date.slice(0, 4)}</span>
                <span className='ml-auto font-semibold tabular-nums text-ink'>{formatNumber(entry.weightKg, 1)} kg</span>
                <Button variant='ghost' size='icon' className='size-8 text-muted' aria-label={`Xoá lần ghi ${shortDate(entry.date)}`}
                  onClick={() => remove.mutate(entry.id, { onError: (error) => toast(errorMessage(error), { tone: 'danger' }) })}>
                  <Trash2 className='size-4' aria-hidden />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Card>
  )
}
