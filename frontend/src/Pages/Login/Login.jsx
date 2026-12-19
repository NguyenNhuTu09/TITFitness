import { useState } from 'react'
import './login.scss'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import Button from '@mui/material/Button'
import Alert from '@mui/material/Alert'
import TextField from '@mui/material/TextField'

import { useAuth } from '../../Context/useAuth'
import { errorMessage } from '../../api/client'
import { LOGIN_IMAGE_URL, LOGO_URL } from '../../Components/Utils/images'

const Login = () => {
  const { user, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [credentials, setCredentials] = useState({ email: '', password: '' })
  const [error, setError] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  if (user) return <Navigate to='/app/home' replace />

  const handleChange = (e) => {
    setCredentials((prev) => ({ ...prev, [e.target.id]: e.target.value }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    setError(null)
    try {
      await login(credentials)
      navigate(location.state?.from?.pathname ?? '/app/home', { replace: true })
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className='Login d-flex flex-rows justify-content-between'>
      <div className='image-login d-flex flex-column align-items-center'>
        <img src={LOGIN_IMAGE_URL} alt='' />
      </div>
      <div className='information d-flex flex-column'>
        <img src={LOGO_URL} alt='TITFitness' />
        <p className='title-login fw-bold'>TIT Fitness</p>

        <form className='form-sub d-flex flex-column' onSubmit={handleSubmit}>
          {error && <Alert severity='error'>{error}</Alert>}
          <TextField fullWidth margin='normal' size='small' type='email' label='Email' variant='outlined' required id='email'
            autoComplete='email' value={credentials.email} onChange={handleChange} />
          <TextField fullWidth margin='normal' size='small' type='password' label='Mật khẩu' variant='outlined' required id='password'
            autoComplete='current-password' value={credentials.password} onChange={handleChange} />

          <Button variant='contained' type='submit' disabled={submitting} sx={{ mt: 2 }}>
            {submitting ? 'Đang đăng nhập...' : 'Đăng nhập'}
          </Button>
        </form>

        <p className='title-register fs-6 fw-bold'>
          Bạn chưa có tài khoản, <Link className='link' to='/register'>Đăng ký</Link>
        </p>
      </div>
    </div>
  )
}
export default Login
