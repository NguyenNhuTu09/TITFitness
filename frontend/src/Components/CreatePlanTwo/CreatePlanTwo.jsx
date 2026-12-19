import { useState } from 'react'
import './createPlanTwo.scss'
import { Link, useNavigate, useParams } from 'react-router-dom'
import NavbarTwo from '../Common/NavbarTwo/NavbarTwo.jsx'
import Loading from '../Common/Loading'
import DayFood from '../DayFood/DayFood.jsx'
import useFetch from '../Hooks/useFetch'
import { planApi } from '../../api/endpoints'
import { errorMessage } from '../../api/client'
import { PLAN_STATUS_LABEL, formatDate } from '../Utils/format'

/** One plan: pick a day, then edit it below. */
const CreatePlanTwo = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const [selectedId, setSelectedId] = useState(null)
  const { data, loading, error, setData } = useFetch(async () => {
    const [plan, days] = await Promise.all([planApi.findById(id), planApi.findDays(id)])
    return { plan, days }
  }, [id])

  const selectedDay = data?.days.find((day) => day.id === selectedId) ?? data?.days[0]

  const handleSaved = (saved) =>
    setData((prev) => ({ ...prev, days: prev.days.map((day) => (day.id === saved.id ? saved : day)) }))

  const handleDelete = async () => {
    if (!window.confirm('Xóa kế hoạch này và toàn bộ các ngày của nó?')) return
    try {
      await planApi.remove(id)
      navigate('/app/user/plan', { replace: true })
    } catch (err) {
      window.alert(errorMessage(err))
    }
  }

  return (
    <div className='create-plan-two d-flex flex-column'>
      <NavbarTwo />
      <div className='body-create-plan-two d-flex flex-column'>
        <div className='nav-create-plan d-flex flex-row justify-content-between'>
          <Link className='link' to='/app/user/plan'>
            <p className='d-flex flex-row align-items-center'><span className='material-symbols-outlined'>arrow_back</span>Quay lại</p>
          </Link>
          {data && (
            <p className='d-flex flex-row align-items-center text-danger' role='button' onClick={handleDelete}>
              <span className='material-symbols-outlined'>delete</span>Xóa kế hoạch
            </p>
          )}
        </div>
        {loading && <Loading />}
        {error && <p className='text-danger'>{error}</p>}
        {data && (
          <>
            <div className='mb-2'>
              <p className='fs-4 fw-bold mb-1'>{data.plan.planName}</p>
              <p className='mb-1'>
                {formatDate(data.plan.dayStart)} – {formatDate(data.plan.dayEnd)} · {PLAN_STATUS_LABEL[data.plan.status] ?? data.plan.status}
              </p>
              {data.plan.descPlan && <p className='text-muted'>{data.plan.descPlan}</p>}
            </div>
            <div className='dashboard-note-plan d-flex flex-column justify-content-between'>
              <div className='dashboard d-flex flex-column'>
                <div className='control-day d-flex flex-row justify-content-between align-items-center'>
                  <div className='day-plan d-flex flex-row align-items-center' style={{ overflowX: 'auto' }}>
                    {data.days.map((day) => (
                      <div key={day.id} role='button' onClick={() => setSelectedId(day.id)}
                        className='day-items d-flex flex-column text-center justify-content-between'
                        style={day.id === selectedDay?.id ? { background: '#4682A9', color: 'white' } : undefined}>
                        <p className='day-name'>{day.dayName}</p>
                        <p className='date'>{formatDate(day.date)}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
            {selectedDay && <DayFood key={selectedDay.id} planId={id} day={selectedDay} onSaved={handleSaved} />}
          </>
        )}
      </div>
    </div>
  )
}

export default CreatePlanTwo
