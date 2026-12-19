import { useState } from 'react'
import { Pencil } from 'lucide-react'
import { errorMessage } from '../../api/client'
import { useBody, useEnergy, useUpdateBody } from '../../api/queries'
import { formatNumber } from '../../lib/format'
import { Button, Card, CardHeader, Field, Input, Modal, Select, Skeleton, useToast } from '../../ui'
import { ACTIVITY, ACTIVITY_LABEL, GOALS, GOAL_LABEL } from '../onboarding/bodyOptions'

const MISSING_LABEL = { birthDate: 'ngày sinh', heightCm: 'chiều cao', weightKg: 'cân nặng', activityLevel: 'mức vận động' }

const BodyForm = ({ body, energy, onClose }) => {
  const toast = useToast()
  const update = useUpdateBody()
  const [form, setForm] = useState({
    heightCm: body.heightCm ?? '',
    weightKg: body.weightKg ?? '',
    activityLevel: body.activityLevel ?? '',
    goal: body.goal ?? '',
    ownTarget: body.dailyCalorieTarget != null,
    dailyCalorieTarget: body.dailyCalorieTarget ?? energy?.suggestedTarget ?? '',
  })
  const set = (changes) => setForm((current) => ({ ...current, ...changes }))
  const orNull = (value) => (value === '' ? null : value)

  const submit = (event) => {
    event.preventDefault()
    update.mutate({
      heightCm: orNull(form.heightCm) && Number(form.heightCm),
      weightKg: orNull(form.weightKg) && Number(form.weightKg),
      activityLevel: orNull(form.activityLevel),
      goal: orNull(form.goal),
      dailyCalorieTarget: form.ownTarget && form.dailyCalorieTarget !== '' ? Number(form.dailyCalorieTarget) : null,
    }, { onSuccess: () => { toast('Đã lưu chỉ số cơ thể'); onClose() } })
  }

  return (
    <form onSubmit={submit} className='flex flex-col gap-4'>
      <div className='grid grid-cols-2 gap-3'>
        <Field label='Chiều cao (cm)'>
          {(props) => <Input {...props} type='number' min={80} max={250} value={form.heightCm} onChange={(e) => set({ heightCm: e.target.value })} />}
        </Field>
        <Field label='Cân nặng (kg)' hint='Cũng ghi vào lịch sử cân nặng hôm nay.'>
          {(props) => <Input {...props} type='number' step='0.1' min={25} max={350} value={form.weightKg} onChange={(e) => set({ weightKg: e.target.value })} />}
        </Field>
      </div>
      <Field label='Mức vận động'>
        {(props) => (
          <Select {...props} value={form.activityLevel} onChange={(e) => set({ activityLevel: e.target.value })}>
            <option value=''>Chưa chọn</option>
            {ACTIVITY.map(({ value, label, description }) => <option key={value} value={value}>{label}: {description}</option>)}
          </Select>
        )}
      </Field>
      <Field label='Mục tiêu'>
        {(props) => (
          <Select {...props} value={form.goal} onChange={(e) => set({ goal: e.target.value })}>
            <option value=''>Chưa chọn</option>
            {GOALS.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
          </Select>
        )}
      </Field>
      <label className='flex items-center gap-2 text-sm text-ink'>
        <input type='checkbox' checked={form.ownTarget} onChange={(e) => set({ ownTarget: e.target.checked })}
          className='size-4 accent-[var(--tf-accent-strong)]' />
        Tự đặt calo mục tiêu thay cho mức gợi ý
      </label>
      {form.ownTarget && (
        <Field label='Calo mục tiêu mỗi ngày (kcal)' hint={energy?.suggestedTarget ? `Mức gợi ý: ${formatNumber(energy.suggestedTarget)} kcal` : null}>
          {(props) => <Input {...props} type='number' required min={800} max={6000} value={form.dailyCalorieTarget}
            onChange={(e) => set({ dailyCalorieTarget: e.target.value })} />}
        </Field>
      )}
      {update.isError && <p role='alert' className='text-sm whitespace-pre-line text-danger'>{errorMessage(update.error)}</p>}
      <div className='flex justify-end gap-2'>
        <Button variant='secondary' onClick={onClose}>Huỷ</Button>
        <Button type='submit' loading={update.isPending}>Lưu</Button>
      </div>
    </form>
  )
}

const Fact = ({ label, value, unit }) => (
  <div>
    <dt className='text-xs text-muted'>{label}</dt>
    <dd className='mt-0.5 font-semibold tabular-nums text-ink'>{value}{unit && value !== '—' && <span className='ml-0.5 text-sm font-normal text-muted'>{unit}</span>}</dd>
  </div>
)

/** Height, weight, activity and goal, with the energy numbers worked out from them. */
export const BodyCard = () => {
  const body = useBody()
  const energy = useEnergy()
  const [editing, setEditing] = useState(false)
  if (body.isPending || energy.isPending) return <Skeleton className='h-64 rounded-card' />
  const b = body.data ?? {}
  const e = energy.data

  return (
    <Card>
      <CardHeader title='Chỉ số cơ thể và mục tiêu' description='Dùng để tính calo mục tiêu mỗi ngày'
        action={<Button variant='ghost' size='sm' onClick={() => setEditing(true)}><Pencil className='size-4' aria-hidden />Sửa</Button>} />
      <div className='flex flex-col gap-5 p-5'>
        <dl className='grid grid-cols-2 gap-4 sm:grid-cols-4'>
          <Fact label='Chiều cao' value={formatNumber(b.heightCm)} unit='cm' />
          <Fact label='Cân nặng' value={formatNumber(b.weightKg, 1)} unit='kg' />
          <Fact label='Vận động' value={ACTIVITY_LABEL[b.activityLevel] ?? '—'} />
          <Fact label='Mục tiêu' value={GOAL_LABEL[b.goal] ?? '—'} />
        </dl>
        {e?.missing?.length ? (
          <p className='rounded-xl bg-warning-soft px-3 py-2 text-sm text-warning'>
            Thêm {e.missing.map((field) => MISSING_LABEL[field] ?? field).join(', ')} để tính calo mục tiêu.
          </p>
        ) : (
          <dl className='grid grid-cols-3 gap-3 rounded-xl bg-surface-2 p-4'>
            <Fact label='BMR' value={formatNumber(e?.bmr)} unit='kcal' />
            <Fact label='TDEE' value={formatNumber(e?.tdee)} unit='kcal' />
            <div>
              <dt className='text-xs text-muted'>{b.dailyCalorieTarget != null ? 'Mục tiêu (tự đặt)' : 'Mục tiêu (gợi ý)'}</dt>
              <dd className='mt-0.5 font-semibold tabular-nums text-accent-strong'>{formatNumber(e?.target)}<span className='ml-0.5 text-sm font-normal text-muted'>kcal</span></dd>
            </div>
          </dl>
        )}
      </div>
      <Modal open={editing} onClose={() => setEditing(false)} title='Chỉ số cơ thể và mục tiêu'>
        {editing && <BodyForm body={b} energy={e} onClose={() => setEditing(false)} />}
      </Modal>
    </Card>
  )
}
