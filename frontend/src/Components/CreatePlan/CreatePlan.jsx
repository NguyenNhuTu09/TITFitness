import { useState } from 'react'
import './createPlan.scss'
import { useNavigate } from 'react-router-dom'
import NavbarTwo from '../Common/NavbarTwo/NavbarTwo'
import Loading from '../Common/Loading'
import { PlanCard } from '../Profile/Cards'
import useFetch from '../Hooks/useFetch'
import { planApi } from '../../api/endpoints'
import { errorMessage } from '../../api/client'
import { bootstrapModal } from '../Utils/format'

const EMPTY_PLAN = { planName: '', dayStart: '', dayEnd: '', descPlan: '' }

const CreatePlan = () => {
  const navigate = useNavigate()
  const { data: plans, loading, error } = useFetch(() => planApi.findMine(), [], [])
  const [form, setForm] = useState(EMPTY_PLAN)
  const [formError, setFormError] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const inProgress = plans.filter((plan) => plan.status === 'IN_PROGRESS').length
  const stats = [
    { className: 'height-weight', inner: 'calo-in', label: 'Tổng số kế hoạch', value: plans.length },
    { className: 'index-bmi-bmr', inner: 'calo-out', label: 'Đang thực hiện', value: inProgress },
    { className: 'recommend', inner: 'motion', label: 'Đã hoàn thành', value: plans.length - inProgress },
  ]

  const handleChange = (e) => setForm((prev) => ({ ...prev, [e.target.id]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setFormError(null)
    setSubmitting(true)
    try {
      const plan = await planApi.create(form)
      bootstrapModal('staticBackdrop')?.hide()
      navigate(`/app/user/plan/create/${plan.id}`)
    } catch (err) {
      setFormError(errorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className='create-plan d-flex flex-column'>
      <NavbarTwo />
      <div className='d-flex flex-column'>
        <div className='body-create-plan d-flex flex-row justify-content-between border border-dark'>
          <div className='body-index d-flex flex-column border border-dark'>
            <div className='nav-1 d-flex flex-row align-items-center justify-content-between'>
              <p className='d-flex flex-row align-items-center'><span className='material-symbols-outlined'>space_dashboard</span>Tổng quan</p>
              <p className='d-flex flex-row align-items-center' role='button' onClick={() => bootstrapModal('staticBackdrop')?.show()}>
                <span className='material-symbols-outlined'>add</span>Tạo kế hoạch
              </p>
            </div>
            <div className='index d-flex flex-row justify-content-between'>
              {stats.map(({ className, inner, label, value }) => (
                <div key={label} className={`${className} d-flex flex-column justify-content-between`}>
                  <p className='fs-6'>{label}</p>
                  <div className={`${inner} d-flex flex-row justify-content-between`}>
                    <p className='fs-5'>{value}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className='plan-history d-flex flex-column border border-dark'>
            <div className='nav-2 d-flex flex-row justify-content-between'>
              <p className='d-flex flex-row align-items-center'><span className='material-symbols-outlined'>schedule</span>Kế hoạch của bạn</p>
            </div>
            <div className='plan d-flex flex-row justify-content-between'>
              <div className='plan-present d-flex flex-row flex-wrap'>
                {loading && <Loading />}
                {error && <p className='text-danger'>{error}</p>}
                {!loading && plans.length === 0 && <p>Chưa có kế hoạch nào. Hãy tạo kế hoạch đầu tiên.</p>}
                {plans.map((plan) => <PlanCard key={plan.id} plan={plan} />)}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className='newPlan modal fade come-from-modal right' id='staticBackdrop' data-bs-backdrop='static' data-bs-keyboard='false' tabIndex='-2' aria-labelledby='staticBackdropLabel' aria-hidden='true'>
        <form onSubmit={handleSubmit}>
          <div className='modal-dialog modal-dialog-centered modal-dialog-scrollable'>
            <div className='modal-content'>
              <div className='modal-header'>
                <h5 className='modal-title' id='staticBackdropLabel'>Tạo kế hoạch mới</h5>
                <button type='button' className='btn-close' data-bs-dismiss='modal' aria-label='Đóng'></button>
              </div>
              <div className='verify modal-body d-flex flex-column'>
                <p>Tên kế hoạch:</p>
                <input type='text' value={form.planName} onChange={handleChange} required maxLength={150} id='planName' />
                <div className='d-flex flex-row justify-content-between'>
                  <div className='d-flex flex-column w-30'>
                    <p>Ngày bắt đầu:</p>
                    <input type='date' value={form.dayStart} onChange={handleChange} required id='dayStart' />
                  </div>
                  <div className='d-flex flex-column w-30'>
                    <p>Ngày kết thúc:</p>
                    <input type='date' value={form.dayEnd} min={form.dayStart} onChange={handleChange} required id='dayEnd' />
                  </div>
                </div>
                <div className='desc-plan d-flex flex-column'>
                  <p>Mô tả kế hoạch</p>
                  <textarea className='form-control note-plan' value={form.descPlan} onChange={handleChange} maxLength={2000} id='descPlan' />
                </div>
                {formError && <div className='alert alert-danger mt-2' style={{ whiteSpace: 'pre-line' }}>{formError}</div>}
              </div>
              <div className='modal-footer'>
                <button type='submit' disabled={submitting}>{submitting ? 'Đang tạo...' : 'Xác nhận'}</button>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}

export default CreatePlan
