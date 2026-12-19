import { useState } from 'react'
import { errorMessage } from '../../api/client'
import { useDuplicatePlan } from '../../api/queries'
import { Button, Field, Input, Modal } from '../../ui'
import { addDays, daysBetween, shortDate, todayIso } from '../../lib/dates'

/** Copies a plan with all its items (unticked) to start on another date. */
export const DuplicateModal = ({ plan, open, onClose, onDuplicated }) => {
  const duplicate = useDuplicatePlan()
  const [planName, setPlanName] = useState('')
  const [dayStart, setDayStart] = useState('')
  const start = dayStart || (plan && (plan.dayEnd >= todayIso() ? addDays(plan.dayEnd, 1) : todayIso()))
  const length = plan ? daysBetween(plan.dayStart, plan.dayEnd) : 0

  const close = () => { setPlanName(''); setDayStart(''); duplicate.reset(); onClose() }
  const submit = (event) => {
    event.preventDefault()
    duplicate.mutate({ planId: plan.id, dayStart: start, planName: planName.trim() || undefined }, {
      onSuccess: (copy) => { close(); onDuplicated?.(copy) },
    })
  }

  return (
    <Modal open={open} onClose={close} title='Nhân bản kế hoạch'
      description={plan && `Chép ${length} ngày cùng mọi món ăn và bài tập (chưa tick) sang ngày mới.`}>
      {plan && (
        <form onSubmit={submit} className='flex flex-col gap-4'>
          <Field label='Tên bản sao'>
            {(props) => <Input {...props} maxLength={150} placeholder={`${plan.planName} (bản sao)`}
              value={planName} onChange={(e) => setPlanName(e.target.value)} />}
          </Field>
          <Field label='Bắt đầu từ' hint={`Kết thúc ${shortDate(addDays(start, length - 1))}`}>
            {(props) => <Input {...props} type='date' required value={start} onChange={(e) => setDayStart(e.target.value)} />}
          </Field>
          {duplicate.isError && <p role='alert' className='text-sm text-danger'>{errorMessage(duplicate.error)}</p>}
          <div className='flex justify-end gap-2'>
            <Button variant='secondary' onClick={close}>Huỷ</Button>
            <Button type='submit' loading={duplicate.isPending}>Nhân bản</Button>
          </div>
        </form>
      )}
    </Modal>
  )
}
