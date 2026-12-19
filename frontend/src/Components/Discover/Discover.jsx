import { useState } from 'react'
import { Link } from 'react-router-dom'
import './discover.scss'
import NavbarTwo from '../Common/NavbarTwo/NavbarTwo.jsx'
import Loading from '../Common/Loading'
import useFetch from '../Hooks/useFetch'
import { planApi } from '../../api/endpoints'
import { PLAN_STATUS_LABEL, formatDate } from '../Utils/format'

const sum = (days, field) => days.reduce((total, day) => total + (day[field] ?? 0), 0)
const iconStyle = { fontSize: 40, color: '#4682A9' }

/** "Theo dõi": progress of the user's plans, day by day. */
const Discover = () => {
  const { data: plans, loading, error } = useFetch(() => planApi.findMine(), [], [])
  const [planId, setPlanId] = useState(null)
  const [selectedDayId, setSelectedDayId] = useState(null)

  // Default to the newest plan still in progress.
  const plan = plans.find((p) => p.id === planId) ?? plans.find((p) => p.status === 'IN_PROGRESS') ?? plans[0]

  const { data: days, error: daysError } = useFetch(
    () => (plan ? planApi.findDays(plan.id) : Promise.resolve([])), [plan?.id], [])
  // Switching plans clears the selection, because the old day id is not in the new list.
  const selectedDay = days.find((day) => day.id === selectedDayId) ?? null

  const caloIn = sum(days, 'caloIn')
  const caloOut = sum(days, 'caloOut')

  return (
    <div className='Discover d-flex flex-column'>
      <NavbarTwo />
      {loading && <Loading />}
      {error && <p className='text-danger p-3'>{error}</p>}
      {!loading && !error && plans.length === 0 && (
        <p className='p-4'>Bạn chưa có kế hoạch nào. <Link to='/app/user/plan'>Tạo kế hoạch mới</Link></p>
      )}
      {plan && (
        <div className='plan d-flex flex-row'>
          <div className='detail-day-plan d-flex flex-column justify'>
            <p className='title-day fs-4 fw-bold'>{plan.planName}</p>
            <p className='title-day fs-6 fw-bold'>{formatDate(plan.dayStart)} – {formatDate(plan.dayEnd)}</p>
            <div className='parameter-day-plan d-flex flex-row justify-content-between'>
              <div className='parameter d-flex flex-column text-center align-items-center'>
                <span className='material-symbols-outlined' style={iconStyle}>restaurant</span>
                <p className='fs-5'>Nạp vào</p>
                <p className='fs-6 fw-bold'>{caloIn}<span> Kcal</span></p>
              </div>
              <div className='parameter d-flex flex-column text-center align-items-center'>
                <span className='material-symbols-outlined' style={iconStyle}>calendar_month</span>
                <p className='fs-5'>Số ngày</p>
                <p className='fs-6 fw-bold'>{days.length}</p>
              </div>
              <div className='parameter d-flex flex-column text-center align-items-center'>
                <span className='material-symbols-outlined' style={iconStyle}>local_fire_department</span>
                <p className='fs-5'>Tiêu thụ</p>
                <p className='fs-6 fw-bold'>{caloOut}<span> Kcal</span></p>
              </div>
            </div>
          </div>

          <div className='my-plan d-flex flex-column'>
            <p className='fs-6 fw-bold'>Kế hoạch của bạn</p>
            <div className='my-plan-01 d-flex flex-row align-items-center'>
              {plans.map((p) => (
                <div className='plan-1' key={p.id} role='button' onClick={() => setPlanId(p.id)}
                  style={p.id === plan.id ? { outline: '2px solid #4682A9' } : undefined}>
                  <p className='d-flex flex-row justify-content-between align-items-center fw-bold'>{p.planName}</p>
                  <p className='d-flex flex-row justify-content-between align-items-center'>Bắt đầu <span>{formatDate(p.dayStart)}</span></p>
                  <p className='d-flex flex-row justify-content-between align-items-center'>Kết thúc<span>{formatDate(p.dayEnd)}</span></p>
                  <div className='status-plan'>
                    <p className='title-status'>{PLAN_STATUS_LABEL[p.status] ?? p.status}</p>
                  </div>
                </div>
              ))}
              <Link className='add-plan d-flex flex-column align-items-center text-center' to='/app/user/plan'>
                <span className='material-symbols-outlined'>add</span>
                <p>Tạo kế hoạch mới</p>
              </Link>
            </div>

            <p className='fs-6 fw-bold'>Tiến độ</p>
            {daysError && <p className='text-danger'>{daysError}</p>}
            <div className='my-plan-02 d-flex flex-row' style={{ overflowX: 'auto' }}>
              {days.map((day) => (
                <div key={day.id} className='d-flex flex daypl'>
                  <div className='day text-center' role='button' onClick={() => setSelectedDayId(day.id)}
                    style={day.id === selectedDay?.id ? { background: '#4682A9', color: 'white' } : undefined}>
                    <p className='fw-bold'>{day.dayName}</p>
                    <p className='fw-normal'>{formatDate(day.date)}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className='note-day-plan d-flex flex-column'>
            <p className='fs-6 fw-bold'>Ghi chú{selectedDay ? ` – ${selectedDay.dayName}` : ''}:</p>
            <textarea className='form-control note' disabled
              value={selectedDay ? `${selectedDay.note ?? ''}\n\nNạp vào: ${selectedDay.caloIn ?? 0} calo · Tiêu thụ: ${selectedDay.caloOut ?? 0} calo`.trim() : 'Chọn một ngày để xem ghi chú'} />
            <Link className='mt-2' to={`/app/user/plan/create/${plan.id}`}>Cập nhật kế hoạch</Link>
          </div>
        </div>
      )}
    </div>
  )
}
export default Discover
