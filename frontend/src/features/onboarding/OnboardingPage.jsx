import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowLeft, ArrowRight, Armchair, Bike, Dumbbell, Flame, Footprints, Scale, TrendingDown, TrendingUp, Zap,
} from 'lucide-react'
import { errorMessage } from '../../api/client'
import { userApi } from '../../api/endpoints'
import { useEnergy, useUpdateBody } from '../../api/queries'
import { useAuth } from '../../Context/useAuth'
import { Logo } from '../../layout/Logo'
import { formatNumber } from '../../lib/format'
import { Button, ChoiceCards, Field, Input, Skeleton, cn } from '../../ui'

const GENDERS = [
  { value: 'Nam', label: 'Nam' },
  { value: 'Nữ', label: 'Nữ' },
  { value: 'Khác', label: 'Khác' },
]

const ACTIVITY = [
  { value: 'SEDENTARY', label: 'Ít vận động', description: 'Ngồi nhiều, hầu như không tập', icon: Armchair },
  { value: 'LIGHT', label: 'Nhẹ', description: 'Tập nhẹ 1–3 buổi mỗi tuần', icon: Footprints },
  { value: 'MODERATE', label: 'Vừa', description: 'Tập 3–5 buổi mỗi tuần', icon: Bike },
  { value: 'ACTIVE', label: 'Nhiều', description: 'Tập nặng 6–7 buổi mỗi tuần', icon: Dumbbell },
  { value: 'VERY_ACTIVE', label: 'Rất nhiều', description: 'Tập rất nặng hoặc làm việc chân tay', icon: Zap },
]

const GOALS = [
  { value: 'LOSE_WEIGHT', label: 'Giảm cân', description: 'Ăn ít hơn nhu cầu khoảng 500 kcal mỗi ngày, giảm chừng 0,5 kg mỗi tuần', icon: TrendingDown },
  { value: 'MAINTAIN', label: 'Giữ cân', description: 'Ăn đúng nhu cầu để giữ cân nặng hiện tại', icon: Scale },
  { value: 'GAIN_MUSCLE', label: 'Tăng cơ', description: 'Ăn dư khoảng 300 kcal mỗi ngày, kết hợp tập sức mạnh', icon: TrendingUp },
]

const STEPS = ['Về bạn', 'Vận động', 'Mục tiêu']

const Stepper = ({ step }) => (
  <ol className='grid list-none grid-cols-3 gap-2 pl-0' aria-label='Các bước'>
    {STEPS.map((label, index) => (
      <li key={label} aria-current={index === step ? 'step' : undefined} className='flex flex-col gap-1.5'>
        <span className={cn('h-1.5 rounded-full', index <= step ? 'bg-accent-strong' : 'bg-surface-2')} />
        <span className={cn('text-xs font-medium', index === step ? 'text-ink' : 'text-muted')}>{index + 1}. {label}</span>
      </li>
    ))}
  </ol>
)

/** The last screen: what the app worked out from the answers. */
const Result = () => {
  const energy = useEnergy()
  if (energy.isPending) return <Skeleton className='h-64 rounded-card' />
  const data = energy.data
  if (!data || data.missing?.length) {
    return <p className='text-sm text-muted'>Chưa đủ thông tin để tính. Bạn có thể bổ sung trong hồ sơ.</p>
  }
  return (
    <div className='flex flex-col gap-5'>
      <div className='rounded-card bg-accent p-6 text-accent-ink'>
        <p className='text-sm font-medium text-accent-ink/80'>Calo mục tiêu mỗi ngày</p>
        <p className='mt-1 text-5xl font-semibold tracking-tight tabular-nums'>{formatNumber(data.target)}<span className='ml-1 text-lg font-medium'>kcal</span></p>
      </div>
      <dl className='grid grid-cols-2 gap-3'>
        <div className='rounded-card border border-line bg-surface p-4'>
          <dt className='text-xs text-muted'>BMR (lúc nghỉ)</dt>
          <dd className='mt-1 text-xl font-semibold tabular-nums text-ink'>{formatNumber(data.bmr)} kcal</dd>
        </div>
        <div className='rounded-card border border-line bg-surface p-4'>
          <dt className='text-xs text-muted'>TDEE (cả ngày)</dt>
          <dd className='mt-1 text-xl font-semibold tabular-nums text-ink'>{formatNumber(data.tdee)} kcal</dd>
        </div>
      </dl>
      <p className='text-sm text-muted'>
        BMR tính theo công thức Mifflin–St Jeor từ tuổi, giới tính, chiều cao và cân nặng. TDEE là BMR nhân với mức vận động,
        rồi mục tiêu cộng hoặc trừ theo lựa chọn của bạn. Bạn đổi được các con số này bất cứ lúc nào trong hồ sơ.
      </p>
    </div>
  )
}

/** Three short steps after sign-up so the app can work out a daily calorie target. */
const OnboardingPage = () => {
  const { user, reloadUser } = useAuth()
  const navigate = useNavigate()
  const updateBody = useUpdateBody()
  const body = user.body ?? {}
  const [step, setStep] = useState(0)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const [form, setForm] = useState({
    gender: GENDERS.some((g) => g.value === user.gender) ? user.gender : '',
    birthDate: user.birthDate ?? '',
    heightCm: body.heightCm ?? '',
    weightKg: body.weightKg ?? '',
    activityLevel: body.activityLevel ?? 'LIGHT',
    goal: body.goal ?? 'MAINTAIN',
  })
  const set = (changes) => setForm((current) => ({ ...current, ...changes }))
  const done = step === STEPS.length

  const save = async () => {
    setSaving(true)
    setError(null)
    try {
      await userApi.updateMe({ gender: form.gender, birthDate: form.birthDate })
      await updateBody.mutateAsync({
        heightCm: Number(form.heightCm),
        weightKg: Number(form.weightKg),
        activityLevel: form.activityLevel,
        goal: form.goal,
        dailyCalorieTarget: body.dailyCalorieTarget ?? null,
      })
      await reloadUser()
      setStep(STEPS.length)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  const next = (event) => {
    event.preventDefault()
    if (step < STEPS.length - 1) setStep(step + 1)
    else save()
  }

  return (
    <div className='min-h-dvh bg-bg'>
      <header className='mx-auto flex max-w-xl items-center justify-between px-4 py-5 sm:px-6'>
        <Logo className='text-ink' />
        {!done && <Link to='/app/home' className='text-sm text-muted hover:text-ink'>Để sau</Link>}
      </header>
      <main className='mx-auto flex max-w-xl flex-col gap-6 px-4 pb-16 sm:px-6'>
        {done ? (
          <>
            <div>
              <h1 className='text-2xl font-semibold tracking-tight text-ink sm:text-3xl'>Xong rồi!</h1>
              <p className='mt-1 text-sm text-muted'>Đây là mức calo app sẽ dùng để tính "còn lại hôm nay" trên dashboard.</p>
            </div>
            <Result />
            <div className='flex flex-wrap gap-2'>
              <Button size='lg' onClick={() => navigate('/app/home', { replace: true })}>Vào dashboard<ArrowRight className='size-4' aria-hidden /></Button>
              <Button size='lg' variant='secondary' onClick={() => navigate('/app/plans?new=1')}>Tạo kế hoạch đầu tiên</Button>
            </div>
          </>
        ) : (
          <form onSubmit={next} className='flex flex-col gap-6'>
            <Stepper step={step} />
            <div>
              <h1 className='text-2xl font-semibold tracking-tight text-ink sm:text-3xl'>
                {['Cho mình biết về bạn', 'Bạn vận động thế nào?', 'Mục tiêu của bạn là gì?'][step]}
              </h1>
              <p className='mt-1 text-sm text-muted'>
                {[
                  `Chào ${user.lastFirstName ?? user.userName}! Các số này dùng để tính nhu cầu calo, chỉ bạn thấy.`,
                  'Chọn mức giống một tuần bình thường của bạn nhất.',
                  'Bạn đổi được mục tiêu bất cứ lúc nào.',
                ][step]}
              </p>
            </div>

            {step === 0 && (
              <div className='flex flex-col gap-4'>
                <ChoiceCards name='gender' label='Giới tính' options={GENDERS} columns={3} value={form.gender}
                  onChange={(gender) => set({ gender })} />
                <Field label='Ngày sinh'>
                  {(props) => <Input {...props} type='date' required max={new Date().toLocaleDateString('sv-SE')}
                    value={form.birthDate} onChange={(e) => set({ birthDate: e.target.value })} />}
                </Field>
                <div className='grid grid-cols-2 gap-3'>
                  <Field label='Chiều cao (cm)'>
                    {(props) => <Input {...props} type='number' inputMode='numeric' required min={80} max={250}
                      value={form.heightCm} onChange={(e) => set({ heightCm: e.target.value })} />}
                  </Field>
                  <Field label='Cân nặng (kg)'>
                    {(props) => <Input {...props} type='number' inputMode='decimal' step='0.1' required min={25} max={350}
                      value={form.weightKg} onChange={(e) => set({ weightKg: e.target.value })} />}
                  </Field>
                </div>
              </div>
            )}
            {step === 1 && (
              <ChoiceCards name='activity' label='Mức vận động' options={ACTIVITY} value={form.activityLevel}
                onChange={(activityLevel) => set({ activityLevel })} />
            )}
            {step === 2 && (
              <ChoiceCards name='goal' label='Mục tiêu' options={GOALS} value={form.goal} onChange={(goal) => set({ goal })} />
            )}

            {error && <p role='alert' className='rounded-xl bg-danger-soft px-3 py-2 text-sm whitespace-pre-line text-danger'>{error}</p>}
            <div className='flex items-center justify-between gap-2'>
              {step > 0 ? (
                <Button variant='ghost' onClick={() => setStep(step - 1)}><ArrowLeft className='size-4' aria-hidden />Quay lại</Button>
              ) : <span />}
              <Button type='submit' size='lg' loading={saving} disabled={step === 0 && !form.gender}>
                {step < STEPS.length - 1 ? 'Tiếp tục' : 'Tính calo của tôi'}
                {step < STEPS.length - 1 ? <ArrowRight className='size-4' aria-hidden /> : <Flame className='size-4' aria-hidden />}
              </Button>
            </div>
          </form>
        )}
      </main>
    </div>
  )
}

export default OnboardingPage
