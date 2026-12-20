import { useState } from 'react'
import { errorMessage } from '../../api/client'
import { useDuplicatePlan } from '../../api/queries'
import { Button, Field, Input, Modal } from '../../ui'
import { addDays, daysBetween, shortDate, todayIso } from '../../lib/dates'

/** Copies a plan with all its items (unticked) to start on another date. */
export const DuplicateModal = ({ plan, open, onClose, onDuplicated, borrowed = false }) => {
  const duplicate = useDuplicatePlan()
  const [planName, setPlanName] = useState('')
  const [dayStart, setDayStart] = useState('')
  // Your own plan continues after it ends; someone else's starts today.
  const start = dayStart || (plan && (!borrowed && plan.dayEnd >= todayIso() ? addDays(plan.dayEnd, 1) : todayIso()))
  const length = plan ? daysBetween(plan.dayStart, plan.dayEnd) : 0

  const close = () => { setPlanName(''); setDayStart(''); duplicate.reset(); onClose() }
  const submit = (event) => {
    event.preventDefault()
    duplicate.mutate({ planId: plan.id, dayStart: start, planName: planName.trim() || undefined }, {
      onSuccess: (copy) => { close(); onDuplicated?.(copy) },
    })
  }

  return (
    <Modal open={open} onClose={close} title={borrowed ? 'Dùng kế hoạch này' : 'Nhân bản kế hoạch'}
      description={plan && (borrowed
        ? `Chép ${length} ngày cùng mọi món ăn và bài tập vào kế hoạch của bạn. Bản sao để Chỉ mình tôi, bạn sửa thoải mái.`
        : `Chép ${length} ngày cùng mọi món ăn và bài tập (chưa tick) sang ngày mới.`)}>
      {plan && (
        <form onSubmit={submit} className='flex flex-col gap-4'>
          <Field label={borrowed ? 'Tên kế hoạch của bạn' : 'Tên bản sao'}>
            {(props) => <Input {...props} maxLength={150} placeholder={borrowed ? plan.planName : `${plan.planName} (bản sao)`}
              value={planName} onChange={(e) => setPlanName(e.target.value)} />}
          </Field>
          <Field label='Bắt đầu từ' hint={`Kết thúc ${shortDate(addDays(start, length - 1))}`}>
            {(props) => <Input {...props} type='date' required value={start} onChange={(e) => setDayStart(e.target.value)} />}
          </Field>
          {duplicate.isError && <p role='alert' className='text-sm text-danger'>{errorMessage(duplicate.error)}</p>}
          <div className='flex justify-end gap-2'>
            <Button variant='secondary' onClick={close}>Huỷ</Button>
            <Button type='submit' loading={duplicate.isPending}>{borrowed ? 'Thêm vào kế hoạch của tôi' : 'Nhân bản'}</Button>
          </div>
        </form>
      )}
    </Modal>
  )
}
