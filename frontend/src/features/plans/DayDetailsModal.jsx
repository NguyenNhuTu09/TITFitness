import { useState } from 'react'
import { errorMessage } from '../../api/client'
import { useUpdatePlanDay } from '../../api/queries'
import { Button, Field, Input, Modal, Textarea } from '../../ui'
import { shortDate, weekday } from '../../lib/dates'

const DayForm = ({ planId, day, onClose }) => {
  const update = useUpdatePlanDay()
  const [form, setForm] = useState({ note: day.note ?? '', extraCaloIn: day.extraCaloIn, extraCaloOut: day.extraCaloOut })
  const set = (changes) => setForm((current) => ({ ...current, ...changes }))

  const submit = (event) => {
    event.preventDefault()
    update.mutate({
      planId, dayId: day.id,
      body: { note: form.note, extraCaloIn: Number(form.extraCaloIn) || 0, extraCaloOut: Number(form.extraCaloOut) || 0 },
    }, { onSuccess: onClose })
  }

  return (
    <form onSubmit={submit} className='flex flex-col gap-4'>
      <Field label='Ghi chú'>
        {(props) => <Textarea {...props} maxLength={2000} placeholder='Cảm nhận, cân nặng sáng nay, điều cần nhớ…'
          value={form.note} onChange={(e) => set({ note: e.target.value })} />}
      </Field>
      <div className='grid grid-cols-2 gap-3'>
        <Field label='Calo nạp thêm' hint='Ăn ngoài kế hoạch'>
          {(props) => <Input {...props} type='number' min={0} max={20000} value={form.extraCaloIn} onChange={(e) => set({ extraCaloIn: e.target.value })} />}
        </Field>
        <Field label='Calo đốt thêm' hint='Đi bộ, đạp xe…'>
          {(props) => <Input {...props} type='number' min={0} max={20000} value={form.extraCaloOut} onChange={(e) => set({ extraCaloOut: e.target.value })} />}
        </Field>
      </div>
      {update.isError && <p role='alert' className='text-sm text-danger'>{errorMessage(update.error)}</p>}
      <div className='flex justify-end gap-2'>
        <Button variant='secondary' onClick={onClose}>Huỷ</Button>
        <Button type='submit' loading={update.isPending}>Lưu</Button>
      </div>
    </form>
  )
}

/** Note and calories outside the planned items for one day. */
export const DayDetailsModal = ({ planId, day, onClose }) => (
  <Modal open={Boolean(day)} onClose={onClose} title='Ghi chú trong ngày'
    description={day && `${weekday(day.date)}, ${shortDate(day.date)} · ${day.dayName}`}>
    {day && <DayForm key={day.id} planId={planId} day={day} onClose={onClose} />}
  </Modal>
)
