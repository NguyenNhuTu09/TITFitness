import { useState } from 'react'
import { Check, Plus, Search } from 'lucide-react'

import { errorMessage } from '../../api/client'
import { useAddPlanItem, useCatalogPages } from '../../api/queries'
import { fallbackTo } from '../../Components/Utils/images'
import { useDebouncedValue } from '../../hooks/useDebouncedValue'
import { MEAL_TYPES, catalogConfig } from '../library/catalogConfig'
import { Button, Field, Input, Modal, Select, Skeleton, TabPanel, Tabs, cn, useToast } from '../../ui'
import { shortDate, weekday } from '../../lib/dates'

const KINDS = [
  { value: 'food', label: 'Món ăn' },
  { value: 'exercise', label: 'Bài tập' },
]

/** Default meal by the time of day. */
const defaultMeal = () => {
  const hour = new Date().getHours()
  return hour < 10 ? 'BREAKFAST' : hour < 15 ? 'LUNCH' : hour < 21 ? 'DINNER' : 'SNACK'
}

const Results = ({ kind, query, chosen, onChoose }) => {
  const config = catalogConfig[kind]
  const results = useCatalogPages(kind, { q: query || undefined, sort: query ? undefined : 'POPULAR' }, 8)
  const items = results.data?.pages.flatMap((page) => page.items) ?? []

  if (results.isPending) return <div className='flex flex-col gap-2'>{[0, 1, 2].map((i) => <Skeleton key={i} className='h-14' />)}</div>
  if (results.isError) return <p role='alert' className='text-sm text-danger'>{errorMessage(results.error)}</p>
  if (items.length === 0) return <p className='py-6 text-center text-sm text-muted'>Không tìm thấy {config.noun} nào.</p>

  return (
    <ul className='flex max-h-64 list-none flex-col gap-1 overflow-y-auto pl-0' aria-label='Kết quả'>
      {items.map((item) => {
        const selected = chosen?.id === item.id
        return (
          <li key={item.id}>
            <button type='button' aria-pressed={selected} onClick={() => onChoose(item)}
              className={cn('flex w-full items-center gap-3 rounded-xl border p-2 text-left transition-colors',
                selected ? 'border-accent-strong bg-accent/15' : 'border-transparent hover:bg-surface-2')}>
              <img src={config.image(item) || config.placeholder} onError={fallbackTo(config.placeholder)} alt=''
                className='size-10 shrink-0 rounded-lg object-cover' loading='lazy' />
              <span className='min-w-0 flex-1'>
                <span className='block truncate text-sm font-medium text-ink'>{config.name(item)}</span>
                <span className='block text-xs text-muted'>
                  {item.calo} kcal{kind === 'exercise' ? ` · ${item.time} phút` : ` · ${config.type(item)}`}
                </span>
              </span>
              {selected && <Check className='size-4 shrink-0 text-accent-strong' aria-hidden />}
            </button>
          </li>
        )
      })}
    </ul>
  )
}

const AddForm = ({ planId, day }) => {
  const toast = useToast()
  const add = useAddPlanItem()
  const [kind, setKind] = useState('food')
  const [query, setQuery] = useState('')
  const [chosen, setChosen] = useState(null)
  const [mealType, setMealType] = useState(defaultMeal)
  const [servings, setServings] = useState(1)
  const [minutes, setMinutes] = useState(30)
  const [time, setTime] = useState('')
  const debounced = useDebouncedValue(query.trim())
  const food = kind === 'food'

  const choose = (item) => {
    setChosen(item)
    if (!food) setMinutes(item.time ?? 30)
  }

  const submit = (event) => {
    event.preventDefault()
    const body = food
      ? { kind: 'MEAL', refId: chosen.id, mealType, servings: Number(servings) }
      : { kind: 'WORKOUT', refId: chosen.id, minutes: Number(minutes) }
    if (time) body.time = time
    add.mutate({ planId, dayId: day.id, body }, {
      onSuccess: () => {
        toast(`Đã thêm ${catalogConfig[kind].name(chosen)}`)
        setChosen(null)
        setTime('')
      },
    })
  }

  return (
    <form onSubmit={submit} className='flex flex-col gap-4'>
      <Tabs id='quick-add' label='Loại' tabs={KINDS} value={kind} className='self-start'
        onChange={(value) => { setKind(value); setChosen(null) }} />
      <TabPanel tabsId='quick-add' value={kind} className='flex flex-col gap-3 focus:outline-none'>
        <Input icon={Search} type='search' aria-label={`Tìm ${catalogConfig[kind].noun}`} autoFocus
          placeholder={catalogConfig[kind].searchHint} value={query} onChange={(e) => setQuery(e.target.value)} />
        <Results kind={kind} query={debounced} chosen={chosen} onChoose={choose} />
      </TabPanel>

      {chosen && (
        <div className='grid grid-cols-2 gap-3 rounded-xl bg-surface-2 p-3'>
          {food ? (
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
      )}

      {add.isError && <p role='alert' className='text-sm text-danger'>{errorMessage(add.error)}</p>}
      <div className='flex items-center justify-end gap-2'>
        <Button type='submit' loading={add.isPending} disabled={!chosen}>
          <Plus className='size-4' aria-hidden />{chosen ? `Thêm ${catalogConfig[kind].name(chosen)}` : 'Chọn một mục để thêm'}
        </Button>
      </div>
    </form>
  )
}

/** Searches the food and exercise library and adds items to one day; stays open to add several. */
export const QuickAddModal = ({ planId, day, onClose }) => (
  <Modal open={Boolean(day)} onClose={onClose} title='Thêm vào ngày'
    description={day && `${weekday(day.date)}, ${shortDate(day.date)} · ${day.dayName}`}>
    {day && <AddForm key={day.id} planId={planId} day={day} />}
  </Modal>
)
