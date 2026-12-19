import { CalendarDays, ChartLine, Flame, UtensilsCrossed } from 'lucide-react'
import { useEffect } from 'react'
import { Logo } from '../../layout/Logo'
import { wakeServer } from '../../lib/wakeServer'

const FEATURES = [
  { icon: CalendarDays, text: 'Lên kế hoạch ăn uống và tập luyện theo tuần, kéo thả giữa các ngày' },
  { icon: Flame, text: 'Calo nạp, đốt và còn lại được tính tự động từ những gì bạn tick' },
  { icon: ChartLine, text: 'Theo dõi chuỗi ngày, cân nặng và tiến độ trên dashboard' },
  { icon: UtensilsCrossed, text: 'Thư viện món ăn Việt và bài tập, lọc theo calo và độ khó' },
]

/** A small sample of the dashboard, to show what the app does before signing in. */
const Preview = () => (
  <div aria-hidden className='grid max-w-sm grid-cols-2 gap-3'>
    <div className='col-span-2 rounded-card bg-accent p-5 text-accent-ink'>
      <p className='text-sm font-medium text-accent-ink/80'>Còn lại hôm nay</p>
      <p className='mt-1 text-4xl font-semibold tracking-tight tabular-nums'>756<span className='ml-1 text-base font-medium'>kcal</span></p>
      <div className='mt-4 h-1.5 rounded-full bg-accent-ink/15'><div className='h-full w-3/5 rounded-full bg-accent-ink' /></div>
    </div>
    {[['Đã nạp', '1.040'], ['Chuỗi ngày', '11']].map(([label, value]) => (
      <div key={label} className='rounded-card border border-white/10 bg-white/5 p-4'>
        <p className='text-xs text-white/60'>{label}</p>
        <p className='mt-1 text-2xl font-semibold tabular-nums text-white'>{value}</p>
      </div>
    ))}
  </div>
)

/** Sign-in pages: the form on the right, what the app does on the left (wide screens only). */
export const AuthLayout = ({ title, description, children, footer }) => {
  useEffect(wakeServer, [])
  return (
  <div className='grid min-h-dvh bg-bg lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]'>
    <aside className='relative hidden flex-col justify-between gap-10 overflow-hidden bg-[#121612] p-10 text-white lg:flex xl:p-14'>
      <Logo className='text-white' />
      <div className='flex flex-col gap-8'>
        <h2 className='max-w-md text-4xl leading-tight font-semibold tracking-tight'>
          Ăn uống và tập luyện có kế hoạch, <span className='text-accent'>thấy rõ từng ngày.</span>
        </h2>
        <ul className='flex max-w-md list-none flex-col gap-4 pl-0'>
          {FEATURES.map(({ icon: Icon, text }) => (
            <li key={text} className='flex items-start gap-3 text-sm text-white/80'>
              <span className='grid size-8 shrink-0 place-items-center rounded-lg bg-white/10 text-accent'><Icon className='size-4' aria-hidden /></span>
              <span className='pt-1.5'>{text}</span>
            </li>
          ))}
        </ul>
      </div>
      <Preview />
    </aside>

    <main className='flex flex-col items-center justify-center px-4 py-10 sm:px-6'>
      <div className='flex w-full max-w-sm flex-col gap-6'>
        <Logo className='text-ink lg:hidden' />
        <div>
          <h1 className='text-2xl font-semibold tracking-tight text-ink sm:text-3xl'>{title}</h1>
          {description && <p className='mt-1 text-sm text-muted'>{description}</p>}
        </div>
        {children}
        {footer && <div className='text-center text-sm text-muted'>{footer}</div>}
      </div>
    </main>
  </div>
  )
}
