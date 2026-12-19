import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarPlus } from 'lucide-react'

import { errorMessage } from '../../api/client'
import { useAddPlanItem, useMyPlans, usePlanDays } from '../../api/queries'
import { formatDate } from '../../Components/Utils/format'
import { MEAL_TYPES } from './catalogConfig'
import { Button, EmptyState, Field, Input, Modal, Select, Skeleton, useToast } from '../../ui'

/** Today's date as YYYY-MM-DD in the user's time zone. */
const todayIso = () => new Date().toLocaleDateString('sv-SE')

/** The plan to suggest: one in progress that covers today, else any in progress, else the newest. */
const defaultPlan = (plans) => {
  const today = todayIso()
  const active = plans.filter((plan) => plan.status === 'IN_PROGRESS')
  return active.find((plan) => plan.dayStart <= today && today <= plan.dayEnd) ?? active[0] ?? plans[0]
}

/** The day to suggest: today if the plan has it, else the next day ahead, else the first. */
const defaultDay = (days) => {
  const today = todayIso()
  return days.find((day) => day.date === today) ?? days.find((day) => day.date > today) ?? days[0]
}

/** Default meal by the time of day. */
const defaultMeal = () => {
  const hour = new Date().getHours()
  return hour < 10 ? 'BREAKFAST' : hour < 15 ? 'LUNCH' : hour < 21 ? 'DINNER' : 'SNACK'
}

const PlanForm = ({ config, item, plans, onDone }) => {
  const toast = useToast()
  const [planId, setPlanId] = useState(() => defaultPlan(plans).id)
  const [dayId, setDayId] = useState(null)
  const [mealType, setMealType] = useState(defaultMeal)
  const [servings, setServings] = useState(1)
  const [minutes, setMinutes] = useState(item.time ?? 30)
  const [time, setTime] = useState('')
  const days = usePlanDays(planId)
  const add = useAddPlanItem()

  const day = days.data?.find((d) => d.id === dayId) ?? (days.data && defaultDay(days.data))
  const isFood = config.kind === 'food'

  const submit = (event) => {
    event.preventDefault()
    const body = isFood
      ? { kind: 'MEAL', refId: item.id, mealType, servings: Number(servings) }
      : { kind: 'WORKOUT', refId: item.id, minutes: Number(minutes) }
    if (time) body.time = time
    add.mutate({ planId, dayId: day.id, body }, {
      onSuccess: () => {
        toast(`Đã thêm ${config.name(item)} vào ${day.dayName}, ${formatDate(day.date)}`)
        onDone()
      },
    })
  }

  return (
    <form onSubmit={submit} className='flex flex-col gap-4'>
      <Field label='Kế hoạch'>
        {(props) => (
          <Select {...props} value={planId} onChange={(e) => { setPlanId(e.target.value); setDayId(null) }}>
            {plans.map((plan) => <option key={plan.id} value={plan.id}>{plan.planName}</option>)}
          </Select>
        )}
      </Field>
      <Field label='Ngày'>
        {(props) => days.isPending ? <Skeleton className='h-10' /> : (
          <Select {...props} value={day?.id ?? ''} onChange={(e) => setDayId(e.target.value)} disabled={!days.data?.length}>
            {days.data?.map((d) => <option key={d.id} value={d.id}>{d.dayName} · {formatDate(d.date)}</option>)}
          </Select>
        )}
      </Field>
      <div className='grid grid-cols-2 gap-3'>
        {isFood ? (
          <>
            <Field label='Bữa'>
              {(props) => (
                <Select {...props} value={mealType} onChange={(e) => setMealType(e.target.value)}>
                  {MEAL_TYPES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </Select>
              )}
            </Field>
            <Field label='Số phần'>
              {(props) => <Input {...props} type='number' min={0.25} max={20} step={0.25} required value={servings}
                onChange={(e) => setServings(e.target.value)} />}
            </Field>
          </>
        ) : (
          <Field label='Số phút'>
            {(props) => <Input {...props} type='number' min={1} max={600} required value={minutes}
              onChange={(e) => setMinutes(e.target.value)} />}
          </Field>
        )}
        <Field label='Giờ (không bắt buộc)'>
          {(props) => <Input {...props} type='time' value={time} onChange={(e) => setTime(e.target.value)} />}
        </Field>
      </div>
      {add.isError && <p role='alert' className='text-sm text-danger'>{errorMessage(add.error)}</p>}
      <div className='flex justify-end gap-2'>
        <Button variant='secondary' onClick={onDone}>Huỷ</Button>
        <Button type='submit' loading={add.isPending} disabled={!day}>
          <CalendarPlus className='size-4' aria-hidden />Thêm vào kế hoạch
        </Button>
      </div>
    </form>
  )
}

/** Picks a plan, a day and the amount, then adds the food or exercise to that day. */
export const AddToPlanModal = ({ config, item, open, onClose }) => {
  const plans = useMyPlans()
  return (
    <Modal open={open} onClose={onClose} title='Thêm vào kế hoạch' description={config.name(item)}>
      {plans.isPending && <Skeleton className='h-40' />}
      {plans.isError && <p role='alert' className='text-sm text-danger'>{errorMessage(plans.error)}</p>}
      {plans.data?.length === 0 && (
        <EmptyState icon={CalendarPlus} title='Bạn chưa có kế hoạch nào'
          description='Tạo một kế hoạch trước, rồi thêm món ăn và bài tập vào từng ngày.'
          action={<Button as={Link} to='/app/plans?new=1' size='sm'>Tạo kế hoạch</Button>} />
      )}
      {plans.data?.length > 0 && open && <PlanForm config={config} item={item} plans={plans.data} onDone={onClose} />}
    </Modal>
  )
}
