import { useState } from 'react'
import { errorMessage } from '../../api/client'
import { useCreatePlan, usePrivacy, useUpdatePlan } from '../../api/queries'
import { Button, Chip, Field, Input, Modal, Textarea, VisibilityPicker } from '../../ui'
import { addDays, daysBetween, todayIso } from '../../lib/dates'
import { DURATIONS } from './planLabels'

const MAX_DAYS = 366

const VISIBILITY_HINT = {
  PUBLIC: 'Ai cũng xem và dùng lại được kế hoạch này (chỉ phần món ăn, bài tập; tiến độ và ghi chú của bạn vẫn ẩn).',
  FOLLOWERS: 'Người theo dõi bạn xem được trên trang cá nhân của bạn.',
  PRIVATE: 'Chỉ mình bạn thấy.',
}

const CreateForm = ({ onClose, onCreated }) => {
  const create = useCreatePlan()
  const update = useUpdatePlan()
  const privacy = usePrivacy()
  const [picked, setPicked] = useState(null)
  const visibility = picked ?? privacy.data?.defaultVisibility.plan ?? 'PRIVATE'
  const [form, setForm] = useState(() => ({ planName: '', dayStart: todayIso(), dayEnd: addDays(todayIso(), 6), descPlan: '' }))
  const set = (changes) => setForm((current) => ({ ...current, ...changes }))
  const length = form.dayStart && form.dayEnd ? daysBetween(form.dayStart, form.dayEnd) : 0
  const rangeError = length < 1 ? 'Ngày kết thúc phải sau ngày bắt đầu'
    : length > MAX_DAYS ? `Một kế hoạch dài tối đa ${MAX_DAYS} ngày` : null

  const submit = (event) => {
    event.preventDefault()
    if (rangeError) return
    // POST /plans takes no visibility (the new plan gets the default), so a different choice is saved right after.
    const fallback = privacy.data?.defaultVisibility.plan ?? 'PRIVATE'
    create.mutate({ ...form, planName: form.planName.trim() }, {
      onSuccess: (created) => {
        if (visibility === fallback) return onCreated?.(created)
        update.mutate({ planId: created.id, changes: { visibility } }, {
          onSuccess: (saved) => onCreated?.(saved),
          onError: () => onCreated?.(created),
        })
      },
    })
  }

  return (
    <form onSubmit={submit} className='flex flex-col gap-4'>
      <Field label='Tên kế hoạch'>
        {(props) => <Input {...props} required maxLength={150} autoFocus placeholder='Ví dụ: Siết cân tháng 1'
          value={form.planName} onChange={(e) => set({ planName: e.target.value })} />}
      </Field>
      <div className='flex flex-col gap-2'>
        <span className='text-sm font-medium text-ink'>Thời gian</span>
        <div className='flex flex-wrap gap-2' role='group' aria-label='Độ dài nhanh'>
          {DURATIONS.map(({ days, label }) => (
            <Chip key={days} selected={length === days} onClick={() => set({ dayEnd: addDays(form.dayStart, days - 1) })}>{label}</Chip>
          ))}
        </div>
        <div className='grid grid-cols-2 gap-3'>
          <Field label='Bắt đầu'>
            {(props) => <Input {...props} type='date' required value={form.dayStart}
              onChange={(e) => set({ dayStart: e.target.value, dayEnd: e.target.value && length > 0 ? addDays(e.target.value, length - 1) : form.dayEnd })} />}
          </Field>
          <Field label='Kết thúc' error={rangeError}>
            {(props) => <Input {...props} type='date' required min={form.dayStart} value={form.dayEnd}
              onChange={(e) => set({ dayEnd: e.target.value })} />}
          </Field>
        </div>
        {!rangeError && <p className='text-sm text-muted'>{length} ngày, mỗi ngày là một cột trên bảng.</p>}
      </div>
      <Field label='Mục tiêu (không bắt buộc)'>
        {(props) => <Textarea {...props} maxLength={2000} placeholder='Ví dụ: giảm 2 kg, tập 4 buổi mỗi tuần'
          value={form.descPlan} onChange={(e) => set({ descPlan: e.target.value })} />}
      </Field>
      <div>
        <VisibilityPicker value={visibility} onChange={setPicked} />
        <p className='mt-1.5 text-sm text-muted'>{VISIBILITY_HINT[visibility]}</p>
      </div>
      {create.isError && <p role='alert' className='text-sm text-danger'>{errorMessage(create.error)}</p>}
      <div className='flex justify-end gap-2'>
        <Button variant='secondary' onClick={onClose}>Huỷ</Button>
        <Button type='submit' loading={create.isPending || update.isPending} disabled={Boolean(rangeError)}>Tạo kế hoạch</Button>
      </div>
    </form>
  )
}

const EditForm = ({ plan, onClose }) => {
  const update = useUpdatePlan()
  const [planName, setPlanName] = useState(plan.planName)
  const [descPlan, setDescPlan] = useState(plan.descPlan ?? '')
  const [visibility, setVisibility] = useState(plan.visibility ?? 'PRIVATE')

  const submit = (event) => {
    event.preventDefault()
    update.mutate({ planId: plan.id, changes: { planName: planName.trim(), descPlan, visibility } }, { onSuccess: onClose })
  }

  return (
    <form onSubmit={submit} className='flex flex-col gap-4'>
      <Field label='Tên kế hoạch'>
        {(props) => <Input {...props} required maxLength={150} value={planName} onChange={(e) => setPlanName(e.target.value)} />}
      </Field>
      <Field label='Mục tiêu'>
        {(props) => <Textarea {...props} maxLength={2000} value={descPlan} onChange={(e) => setDescPlan(e.target.value)} />}
      </Field>
      <div>
        <VisibilityPicker value={visibility} onChange={setVisibility} />
        <p className='mt-1.5 text-sm text-muted'>{VISIBILITY_HINT[visibility]}</p>
      </div>
      {update.isError && <p role='alert' className='text-sm text-danger'>{errorMessage(update.error)}</p>}
      <div className='flex justify-end gap-2'>
        <Button variant='secondary' onClick={onClose}>Huỷ</Button>
        <Button type='submit' loading={update.isPending}>Lưu</Button>
      </div>
    </form>
  )
}

/** Creates a plan, or with `plan` renames it and changes its goal (dates are fixed once days exist). */
export const PlanFormModal = ({ open, onClose, plan, onCreated }) => (
  <Modal open={open} onClose={onClose} title={plan ? 'Sửa kế hoạch' : 'Tạo kế hoạch mới'}
    description={plan ? undefined : 'Đặt tên và chọn thời gian, rồi kéo món ăn và bài tập vào từng ngày.'}>
    {open && (plan ? <EditForm plan={plan} onClose={onClose} /> : <CreateForm onClose={onClose} onCreated={onCreated} />)}
  </Modal>
)
