import { useMemo, useState } from 'react'
import './dayFood.scss'
import { exerciseApi, foodApi, planApi } from '../../api/endpoints'
import { errorMessage } from '../../api/client'
import { formatDate } from '../Utils/format'
import { EXERCISE_PLACEHOLDER, FOOD_PLACEHOLDER, fallbackTo } from '../Utils/images'

const MEAL_TYPES = [
  ['BREAKFAST', 'Bữa sáng'],
  ['LUNCH', 'Bữa trưa'],
  ['DINNER', 'Bữa tối'],
  ['SNACK', 'Bữa phụ'],
]
const mealLabel = Object.fromEntries(MEAL_TYPES)

/**
 * Edits one day of a plan: its meals and workouts (each can be ticked done), the note and extra calories.
 * Every change to an item is saved right away; the note and extras are saved with the Lưu button.
 * Render it with key={day.id} so the form resets when another day is selected.
 */
const DayFood = ({ planId, day: initialDay, onSaved }) => {
  const [day, setDay] = useState(initialDay)
  const [form, setForm] = useState({
    note: initialDay.note ?? '',
    extraCaloIn: initialDay.extraCaloIn ?? 0,
    extraCaloOut: initialDay.extraCaloOut ?? 0,
  })
  const [picker, setPicker] = useState(null) // 'food' | 'exercise' | null
  const [mealType, setMealType] = useState('LUNCH')
  const [catalog, setCatalog] = useState([])
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState(null)
  const [busy, setBusy] = useState(false)

  const changed = (saved) => {
    setDay(saved)
    onSaved?.(saved)
  }

  const run = async (action, successText) => {
    setBusy(true)
    setStatus(null)
    try {
      changed(await action())
      if (successText) setStatus({ type: 'success', text: successText })
    } catch (err) {
      setStatus({ type: 'danger', text: errorMessage(err) })
    } finally {
      setBusy(false)
    }
  }

  const openPicker = async (kind) => {
    setPicker(kind)
    setQuery('')
    setCatalog([])
    try {
      setCatalog(kind === 'food' ? await foodApi.findAll() : await exerciseApi.findAll())
    } catch (err) {
      setStatus({ type: 'danger', text: errorMessage(err) })
    }
  }

  const visibleCatalog = useMemo(() => {
    const q = query.trim().toLowerCase()
    const name = (entry) => (picker === 'food' ? entry.nameFood : entry.nameExer)
    return q ? catalog.filter((entry) => name(entry).toLowerCase().includes(q)) : catalog
  }, [catalog, query, picker])

  const pick = (entry) => {
    const body = picker === 'food'
      ? { kind: 'MEAL', refId: entry.id, mealType }
      : { kind: 'WORKOUT', refId: entry.id }
    run(() => planApi.addItem(planId, day.id, body), `Đã thêm ${picker === 'food' ? entry.nameFood : entry.nameExer}`)
  }

  const updateItem = (item, body) => run(() => planApi.updateItem(planId, day.id, item.id, body))
  const removeItem = (item) => run(() => planApi.removeItem(planId, day.id, item.id), `Đã xoá ${item.name}`)

  const handleSave = () => run(() => planApi.updateDay(planId, day.id, {
    note: form.note,
    extraCaloIn: Number(form.extraCaloIn) || 0,
    extraCaloOut: Number(form.extraCaloOut) || 0,
  }), 'Đã lưu')

  const setField = (e) => setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }))
  const balance = (day.caloIn ?? 0) - (day.caloOut ?? 0)

  return (
    <div className='day-food'>
      <div className='nav-control d-flex flex-row justify-content-between'>
        <div className='nav-1 d-flex flex-column'>
          <p className='title-dayPlan'>{day.dayName}</p>
          <div className='control d-flex flex-row justify-content-between'>
            <div className='infor-day d-flex flex-row align-items-center'>
              <p className='input-day'>{formatDate(day.date)}</p>
            </div>
            <p className='d-flex flex-row align-items-center' role='button' onClick={busy ? undefined : handleSave}>
              <span className='material-symbols-outlined'>bookmark</span>{busy ? 'Đang lưu...' : 'Lưu'}
            </p>
          </div>
          <p className='mt-2 mb-1'>
            Đã nạp <b>{day.caloIn ?? 0}</b>/{day.plannedCaloIn ?? 0} calo · Đã đốt <b>{day.caloOut ?? 0}</b>/{day.plannedCaloOut ?? 0} calo
            · Chênh lệch <b>{balance > 0 ? '+' : ''}{balance}</b> · Hoàn thành {day.doneCount ?? 0}/{day.itemCount ?? 0}
          </p>
          <div className='d-flex flex-row gap-3'>
            <label>Calo nạp thêm (ngoài kế hoạch)
              <input className='form-control' type='number' min={0} max={20000} name='extraCaloIn' value={form.extraCaloIn} onChange={setField} />
            </label>
            <label>Calo đốt thêm
              <input className='form-control' type='number' min={0} max={20000} name='extraCaloOut' value={form.extraCaloOut} onChange={setField} />
            </label>
          </div>
          {status && <p className={`text-${status.type} mt-2 mb-0`}>{status.text}</p>}
        </div>
        <div className='note'>
          <textarea className='form-control note-plan' placeholder='Ghi chú' name='note' maxLength={2000}
            value={form.note} onChange={setField} />
        </div>
      </div>

      <ul className='list-group my-3'>
        {(day.items ?? []).length === 0 && <li className='list-group-item'>Chưa có bữa ăn hay bài tập nào trong ngày này.</li>}
        {(day.items ?? []).map((item) => {
          const isMeal = item.kind === 'MEAL'
          return (
            <li key={item.id} className='list-group-item d-flex flex-row align-items-center gap-3'>
              <input type='checkbox' className='form-check-input m-0' checked={item.done} disabled={busy}
                aria-label={`Đã hoàn thành ${item.name}`} onChange={(e) => updateItem(item, { done: e.target.checked })} />
              <img src={item.imageUrl || (isMeal ? FOOD_PLACEHOLDER : EXERCISE_PLACEHOLDER)}
                onError={fallbackTo(isMeal ? FOOD_PLACEHOLDER : EXERCISE_PLACEHOLDER)} alt='' width={48} height={48}
                style={{ objectFit: 'cover', borderRadius: 8 }} />
              <div className='flex-grow-1'>
                <p className={`fw-bold m-0 ${item.done ? 'text-decoration-line-through' : ''}`}>{item.name}</p>
                <small className='text-muted'>
                  {item.time ? `${item.time.slice(0, 5)} · ` : ''}
                  {isMeal ? `${mealLabel[item.mealType] ?? ''} · ` : ''}
                  {isMeal ? '+' : '−'}{item.calories} calo
                </small>
              </div>
              {isMeal ? (
                <label className='d-flex align-items-center gap-1'>Phần
                  <input className='form-control form-control-sm' style={{ width: 70 }} type='number' min={0.25} max={20} step={0.25}
                    defaultValue={item.servings} disabled={busy}
                    onBlur={(e) => Number(e.target.value) !== item.servings && updateItem(item, { servings: Number(e.target.value) })} />
                </label>
              ) : (
                <label className='d-flex align-items-center gap-1'>Phút
                  <input className='form-control form-control-sm' style={{ width: 70 }} type='number' min={1} max={600}
                    defaultValue={item.minutes} disabled={busy}
                    onBlur={(e) => Number(e.target.value) !== item.minutes && updateItem(item, { minutes: Number(e.target.value) })} />
                </label>
              )}
              <span className='material-symbols-outlined' role='button' aria-label={`Xoá ${item.name}`}
                onClick={busy ? undefined : () => removeItem(item)}>delete</span>
            </li>
          )
        })}
      </ul>

      <div className='add-food-day d-flex flex-row justify-content-center gap-3'>
        <button type='button' className='add d-flex flex-row align-items-center justify-content-between' onClick={() => openPicker('food')}>
          <span className='material-symbols-outlined'>restaurant_menu</span>Thêm bữa ăn
        </button>
        <button type='button' className='add d-flex flex-row align-items-center justify-content-between' onClick={() => openPicker('exercise')}>
          <span className='material-symbols-outlined'>fitness_center</span>Thêm bài tập
        </button>
      </div>

      {picker && (
        <div className='food-day-plan d-flex flex-column'>
          <div className='d-flex flex-row justify-content-between align-items-center gap-2'>
            <p className='fw-bold m-0'>{picker === 'food' ? 'Chọn món ăn' : 'Chọn bài tập'}</p>
            {picker === 'food' && (
              <select className='form-select w-auto' value={mealType} onChange={(e) => setMealType(e.target.value)} aria-label='Bữa'>
                {MEAL_TYPES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            )}
            <input className='form-control w-50' placeholder='Tìm kiếm' value={query} onChange={(e) => setQuery(e.target.value)} />
            <span className='material-symbols-outlined' role='button' onClick={() => setPicker(null)}>close</span>
          </div>
          <div className='food-day d-flex flex-row flex-wrap'>
            {visibleCatalog.length === 0 && <p>Không có mục nào.</p>}
            {visibleCatalog.map((entry) => {
              const isFood = picker === 'food'
              const image = isFood ? entry.imageFood : entry.imageExer
              const fallback = isFood ? FOOD_PLACEHOLDER : EXERCISE_PLACEHOLDER
              return (
                <div key={entry.id} className='food-items-final d-flex flex-column mb-3'>
                  <div className='infor-food d-flex flex-row justify-content-between'>
                    <div className='image-food'>
                      <img src={image || fallback} onError={fallbackTo(fallback)} alt='' />
                    </div>
                    <div className='infor d-flex flex-column'>
                      <div className='d-flex flex-row justify-content-end'><p className='name-food fw-bold'>{isFood ? entry.nameFood : entry.nameExer}</p></div>
                      <div className='d-flex flex-row justify-content-end'><p className='calo-food'><span>{entry.calo}</span>Calo</p></div>
                      <div className='d-flex flex-row justify-content-end'><p className='type-food'>{isFood ? entry.typeFood : `${entry.time} phút`}</p></div>
                    </div>
                  </div>
                  <div className='control-food d-flex flex-row justify-content-end'>
                    <button type='button' className='btn-delete' disabled={busy} onClick={() => pick(entry)}>Thêm</button>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

export default DayFood
