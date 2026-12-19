import { useMemo, useState } from 'react'
import './dayFood.scss'
import { exerciseApi, foodApi, planApi } from '../../api/endpoints'
import { errorMessage } from '../../api/client'
import { formatDate } from '../Utils/format'
import { EXERCISE_PLACEHOLDER, FOOD_PLACEHOLDER, fallbackTo } from '../Utils/images'

/**
 * Edits one day of a plan: note, calories in (meals) and calories out (exercise).
 * Picking a food or an exercise adds its calories and writes a line in the note,
 * so the choice is saved with the day (the API stores note + caloIn + caloOut).
 * Render it with key={day.id} so the form resets when another day is selected.
 */
const DayFood = ({ planId, day, onSaved }) => {
  const [form, setForm] = useState({ note: day.note ?? '', caloIn: day.caloIn ?? 0, caloOut: day.caloOut ?? 0 })
  const [picker, setPicker] = useState(null) // 'food' | 'exercise' | null
  const [items, setItems] = useState([])
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState(null)
  const [saving, setSaving] = useState(false)

  const openPicker = async (kind) => {
    setPicker(kind)
    setQuery('')
    setItems([])
    try {
      setItems(kind === 'food' ? await foodApi.findAll() : await exerciseApi.findAll())
    } catch (err) {
      setStatus({ type: 'danger', text: errorMessage(err) })
    }
  }

  const visibleItems = useMemo(() => {
    const q = query.trim().toLowerCase()
    const name = (item) => (picker === 'food' ? item.nameFood : item.nameExer)
    return q ? items.filter((item) => name(item).toLowerCase().includes(q)) : items
  }, [items, query, picker])

  const pick = (item) => {
    const isFood = picker === 'food'
    const line = isFood ? `🍽 ${item.nameFood} (+${item.calo} calo)` : `🏃 ${item.nameExer} – ${item.time} phút (-${item.calo} calo)`
    setForm((prev) => ({
      note: prev.note ? `${prev.note}\n${line}` : line,
      caloIn: isFood ? Number(prev.caloIn) + item.calo : prev.caloIn,
      caloOut: isFood ? prev.caloOut : Number(prev.caloOut) + item.calo,
    }))
    setStatus({ type: 'info', text: 'Đã thêm, nhớ bấm Lưu.' })
  }

  const handleSave = async () => {
    setSaving(true)
    setStatus(null)
    try {
      const saved = await planApi.updateDay(planId, day.id, {
        note: form.note,
        caloIn: Number(form.caloIn) || 0,
        caloOut: Number(form.caloOut) || 0,
      })
      onSaved?.(saved)
      setStatus({ type: 'success', text: 'Đã lưu' })
    } catch (err) {
      setStatus({ type: 'danger', text: errorMessage(err) })
    } finally {
      setSaving(false)
    }
  }

  const setField = (e) => setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }))
  const balance = Number(form.caloIn || 0) - Number(form.caloOut || 0)

  return (
    <div className='day-food'>
      <div className='nav-control d-flex flex-row justify-content-between'>
        <div className='nav-1 d-flex flex-column'>
          <p className='title-dayPlan'>{day.dayName}</p>
          <div className='control d-flex flex-row justify-content-between'>
            <div className='infor-day d-flex flex-row align-items-center'>
              <p className='input-day'>{formatDate(day.date)}</p>
            </div>
            <p className='d-flex flex-row align-items-center' role='button' onClick={handleSave}>
              <span className='material-symbols-outlined'>bookmark</span>{saving ? 'Đang lưu...' : 'Lưu'}
            </p>
          </div>
          <div className='d-flex flex-row gap-3 mt-2'>
            <label>Calo nạp vào
              <input className='form-control' type='number' min={0} max={20000} name='caloIn' value={form.caloIn} onChange={setField} />
            </label>
            <label>Calo tiêu thụ
              <input className='form-control' type='number' min={0} max={20000} name='caloOut' value={form.caloOut} onChange={setField} />
            </label>
            <p className='align-self-end fw-bold mb-2'>Chênh lệch: {balance > 0 ? '+' : ''}{balance} calo</p>
          </div>
          {status && <p className={`text-${status.type} mt-2 mb-0`}>{status.text}</p>}
        </div>
        <div className='note'>
          <textarea className='form-control note-plan' placeholder='Ghi chú' name='note' maxLength={2000}
            value={form.note} onChange={setField} />
        </div>
      </div>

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
          <div className='d-flex flex-row justify-content-between align-items-center'>
            <p className='fw-bold m-0'>{picker === 'food' ? 'Chọn món ăn' : 'Chọn bài tập'}</p>
            <input className='form-control w-50' placeholder='Tìm kiếm' value={query} onChange={(e) => setQuery(e.target.value)} />
            <span className='material-symbols-outlined' role='button' onClick={() => setPicker(null)}>close</span>
          </div>
          <div className='food-day d-flex flex-row flex-wrap'>
            {visibleItems.length === 0 && <p>Không có mục nào.</p>}
            {visibleItems.map((item) => {
              const isFood = picker === 'food'
              const image = isFood ? item.imageFood : item.imageExer
              const fallback = isFood ? FOOD_PLACEHOLDER : EXERCISE_PLACEHOLDER
              return (
                <div key={item.id} className='food-items-final d-flex flex-column mb-3'>
                  <div className='infor-food d-flex flex-row justify-content-between'>
                    <div className='image-food'>
                      <img src={image || fallback} onError={fallbackTo(fallback)} alt='' />
                    </div>
                    <div className='infor d-flex flex-column'>
                      <div className='d-flex flex-row justify-content-end'><p className='name-food fw-bold'>{isFood ? item.nameFood : item.nameExer}</p></div>
                      <div className='d-flex flex-row justify-content-end'><p className='calo-food'><span>{item.calo}</span>Calo</p></div>
                      <div className='d-flex flex-row justify-content-end'><p className='type-food'>{isFood ? item.typeFood : `${item.time} phút`}</p></div>
                    </div>
                  </div>
                  <div className='control-food d-flex flex-row justify-content-end'>
                    <button type='button' className='btn-delete' onClick={() => pick(item)}>Chọn</button>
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
