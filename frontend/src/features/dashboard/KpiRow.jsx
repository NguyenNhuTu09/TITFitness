import { Link } from 'react-router-dom'
import { Flame, Target, Trophy, Utensils } from 'lucide-react'
import { formatNumber } from '../../lib/format'
import { Skeleton, Stat } from '../../ui'

/** Four numbers for today: calories left, eaten, burned, and the streak. */
export const KpiRow = ({ today, profileLink }) => {
  if (!today) {
    return (
      <div className='grid grid-cols-2 gap-3 lg:grid-cols-4' aria-label='Đang tải'>
        {[0, 1, 2, 3].map((i) => <Skeleton key={i} className='h-32 rounded-card' />)}
      </div>
    )
  }
  const { stats, energy, remainingCalories, streak } = today
  const target = energy?.target

  return (
    <div className='grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4'>
      <Stat highlight icon={Target} label='Còn lại hôm nay' className='col-span-2 sm:col-span-3 lg:col-span-1'
        value={remainingCalories == null ? '—' : formatNumber(remainingCalories)} unit={remainingCalories == null ? null : 'kcal'}
        hint={target == null
          ? <Link to={profileLink} className='font-medium text-accent-ink underline'>Điền chiều cao, cân nặng để tính mục tiêu</Link>
          : `Mục tiêu ${formatNumber(target)} − nạp ${formatNumber(stats.caloIn)} + đốt ${formatNumber(stats.caloOut)}`} />
      <Stat icon={Utensils} label='Đã nạp' value={formatNumber(stats.caloIn)} unit='kcal'
        hint={`Dự kiến ${formatNumber(stats.plannedCaloIn)} kcal · ${stats.mealsDone} bữa`} />
      <Stat icon={Flame} label='Đã đốt' value={formatNumber(stats.caloOut)} unit='kcal'
        hint={`${stats.workoutMinutes} phút tập · dự kiến ${formatNumber(stats.plannedCaloOut)}`} />
      <Stat icon={Trophy} label='Chuỗi ngày' className='col-span-2 sm:col-span-1' value={streak.current} unit='ngày'
        hint={streak.best > 0 ? `Kỷ lục ${streak.best} ngày` : 'Tick một mục để bắt đầu chuỗi'} />
    </div>
  )
}
