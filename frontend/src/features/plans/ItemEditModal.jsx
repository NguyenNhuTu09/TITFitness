import { useState } from 'react'
import { errorMessage } from '../../api/client'
import { useUpdatePlanItem } from '../../api/queries'
import { MEAL_TYPES } from '../library/catalogConfig'
import { Button, Field, Input, Modal, Select, Textarea } from '../../ui'
import { shortDate, shortTime, weekday } from '../../lib/dates'

const EditForm = ({ planId, day, item, days, onClose }) => {
  const update = useUpdatePlanItem()
  const meal = item.kind === 'MEAL'
  const [form, setForm] = useState({
    mealType: item.mealType ?? 'SNACK',
    servings: item.servings ?? 1,
    minutes: item.minutes ?? 30,
    time: shortTime(item.time),
    note: item.note ?? '',
    dayId: day.id,
  })
  const set = (changes) => setForm((current) => ({ ...current, ...changes }))

  const submit = (event) => {
    event.preventDefault()
    const changes = meal
      ? { mealType: form.mealType, servings: Number(form.servings) }
      : { minutes: Number(form.minutes) }
    if (form.time) changes.time = form.time
    changes.note = form.note
    if (form.dayId !== day.id) changes.dayId = form.dayId
    // Optimistic: the board shows the change at once, so the dialog can close straight away.
    update.mutate({ planId, dayId: day.id, itemId: item.id, changes })
    onClose()
  }

  return (
    <form onSubmit={submit} className='flex flex-col gap-4'>
      <div className='grid grid-cols-2 gap-3'>
        {meal ? (
          <>
            <Field label='Bữa'>
              {(props) => (
                <Select {...props} value={form.mealType} onChange={(e) => set({ mealType: e.target.value })}>
                  {MEAL_TYPES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </Select>
              )}
            </Field>
            <Field label='Số phần'>
              {(props) => <Input {...props} type='number' min={0.25} max={20} step={0.25} required value={form.servings}
                onChange={(e) => set({ servings: e.target.value })} />}
            </Field>
          </>
        ) : (
          <Field label='Số phút'>
            {(props) => <Input {...props} type='number' min={1} max={600} required value={form.minutes}
              onChange={(e) => set({ minutes: e.target.value })} />}
          </Field>
        )}
        <Field label='Giờ'>
          {(props) => <Input {...props} type='time' value={form.time} onChange={(e) => set({ time: e.target.value })} />}
        </Field>
      </div>
      <Field label='Ngày' hint='Hoặc kéo thẻ sang cột khác trên bảng.'>
        {(props) => (
          <Select {...props} value={form.dayId} onChange={(e) => set({ dayId: e.target.value })}>
            {days.map((d) => <option key={d.id} value={d.id}>{weekday(d.date)}, {shortDate(d.date)} · {d.dayName}</option>)}
          </Select>
        )}
      </Field>
      <Field label='Ghi chú'>
        {(props) => <Textarea {...props} maxLength={500} className='min-h-16' value={form.note} onChange={(e) => set({ note: e.target.value })} />}
      </Field>
      {update.isError && <p role='alert' className='text-sm text-danger'>{errorMessage(update.error)}</p>}
      <div className='flex justify-end gap-2'>
        <Button variant='secondary' onClick={onClose}>Huỷ</Button>
        <Button type='submit'>Lưu</Button>
      </div>
    </form>
  )
}

/** Changes the amount, time, note or day of an item. `target` = { day, item } or null. */
export const ItemEditModal = ({ planId, target, days, onClose }) => (
  <Modal open={Boolean(target)} onClose={onClose} title='Sửa mục' description={target?.item.name}>
    {target && <EditForm key={target.item.id} planId={planId} day={target.day} item={target.item} days={days} onClose={onClose} />}
  </Modal>
)
