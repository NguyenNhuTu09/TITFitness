import { useState } from 'react'
import './register.scss'
import { Link, useNavigate } from 'react-router-dom'

import { useAuth } from '../../Context/useAuth'
import { errorMessage } from '../../api/client'
import { placeholder } from '../../Components/Utils/images'

const REGISTER_IMAGE = placeholder('TITFitness', { width: 600, height: 800 })

const Register = () => {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({
    lastFirstName: '',
    email: '',
    password: '',
    confirmPassword: '',
    userName: '',
    birthDate: '',
    phone: '',
    gender: 'Nam',
    address: '',
  })
  const [error, setError] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.id]: e.target.value }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(null)
    if (form.password !== form.confirmPassword) {
      setError('Mật khẩu nhập lại không khớp')
      return
    }
    setSubmitting(true)
    try {
      // eslint-disable-next-line no-unused-vars
      const { confirmPassword, ...body } = form
      // Image upload needs a login and the API has no profile update yet, so no avatar here.
      await register({ ...body, birthDate: body.birthDate || null, phone: body.phone || null })
      navigate('/app/home', { replace: true })
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className='Register d-flex flex-row justify-content-between'>
      <div className='infor-register d-flex flex-column'>
        <p className='fs-2 fw-bold'>Đăng ký</p>
        <form onSubmit={handleSubmit} className='d-flex flex-column'>
          {error && <div className='alert alert-danger' style={{ whiteSpace: 'pre-line' }}>{error}</div>}
          <div className='infor d-flex flex-row'>
            <div className='infor-01 d-flex flex-column'>
              <input className='form-control name' type='text' placeholder='Họ và tên'
                value={form.lastFirstName} onChange={handleChange} required maxLength={100} id='lastFirstName' />
              <div className='date-gender d-flex flex-row justify-content-between'>
                <input className='form-control date' type='date' value={form.birthDate}
                  onChange={handleChange} id='birthDate' />
                <select className='form-select' value={form.gender} onChange={handleChange} id='gender'>
                  <option value='Nam'>Nam</option>
                  <option value='Nữ'>Nữ</option>
                  <option value='Khác'>Khác</option>
                </select>
              </div>
              <input className='form-control name' type='tel' placeholder='Số điện thoại'
                value={form.phone} onChange={handleChange} pattern='\+?[0-9 ]{8,15}' id='phone' />
            </div>
            <div className='infor-02 d-flex flex-column'>
              <input className='form-control' type='text' placeholder='Địa chỉ'
                value={form.address} onChange={handleChange} maxLength={255} id='address' />
              <input className='form-control' type='email' placeholder='Email'
                value={form.email} onChange={handleChange} required autoComplete='email' id='email' />
              <input className='form-control' type='text' placeholder='Tên người dùng'
                value={form.userName} onChange={handleChange} required maxLength={50} id='userName' />
              <input className='form-control' type='password' placeholder='Mật khẩu (ít nhất 8 ký tự)'
                value={form.password} onChange={handleChange} required minLength={8} maxLength={72}
                autoComplete='new-password' id='password' />
              <input className='form-control' type='password' placeholder='Nhập lại mật khẩu'
                value={form.confirmPassword} onChange={handleChange} required autoComplete='new-password' id='confirmPassword' />
            </div>
          </div>

          <div className='footer-res d-flex flex-column align-items-center'>
            <button type='submit' className='btn btn-primary fs-5 fw-bold' disabled={submitting}>
              {submitting ? 'Đang tạo tài khoản...' : 'Đăng ký'}
            </button>
            <p className='fs-6 fw-bold'>Bạn đã có tài khoản, <Link to='/login'>Đăng nhập</Link></p>
          </div>
        </form>
      </div>
      <div className='image-register d-flex align-items-center'>
        <img src={REGISTER_IMAGE} alt='' />
      </div>
    </div>
  )
}

export default Register
