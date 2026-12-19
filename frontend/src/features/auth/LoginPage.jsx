import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { LogIn } from 'lucide-react'
import { errorMessage } from '../../api/client'
import { useAuth } from '../../Context/useAuth'
import { useTakingLong } from '../../hooks/useTakingLong'
import { COLD_START_HINT } from '../../lib/wakeServer'
import { Button, Field, Input, PasswordInput } from '../../ui'
import { AuthLayout } from './AuthLayout'

// A deployed demo can offer a ready account (set both in the frontend's environment).
const DEMO = import.meta.env.VITE_DEMO_EMAIL && import.meta.env.VITE_DEMO_PASSWORD
  ? { email: import.meta.env.VITE_DEMO_EMAIL, password: import.meta.env.VITE_DEMO_PASSWORD }
  : null

const LoginPage = () => {
  const { user, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [credentials, setCredentials] = useState({ email: '', password: '' })
  const [error, setError] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const slow = useTakingLong(submitting)

  if (user) return <Navigate to='/app/home' replace />

  const signIn = async (body) => {
    setSubmitting(true)
    setError(null)
    try {
      await login(body)
      navigate(location.state?.from?.pathname ?? '/app/home', { replace: true })
    } catch (err) {
      setError(errorMessage(err))
      setSubmitting(false)
    }
  }

  const set = (field) => (event) => setCredentials((current) => ({ ...current, [field]: event.target.value }))

  return (
    <AuthLayout title='Chào mừng trở lại' description='Đăng nhập để xem kế hoạch và tiến độ hôm nay.'
      footer={<>Chưa có tài khoản? <Link to='/register' className='font-medium text-ink underline'>Đăng ký</Link></>}>
      <form onSubmit={(e) => { e.preventDefault(); signIn(credentials) }} className='flex flex-col gap-4'>
        {error && <p role='alert' className='rounded-xl bg-danger-soft px-3 py-2 text-sm whitespace-pre-line text-danger'>{error}</p>}
        <Field label='Email'>
          {(props) => <Input {...props} type='email' required autoComplete='email' autoFocus placeholder='ban@vidu.com'
            value={credentials.email} onChange={set('email')} />}
        </Field>
        <Field label='Mật khẩu'>
          {(props) => <PasswordInput {...props} required autoComplete='current-password'
            value={credentials.password} onChange={set('password')} />}
        </Field>
        <Button type='submit' size='lg' loading={submitting} className='justify-center'>
          <LogIn className='size-4' aria-hidden />Đăng nhập
        </Button>
        {slow && <p role='status' className='text-center text-sm text-muted'>{COLD_START_HINT}</p>}
        {DEMO && (
          <Button variant='secondary' className='justify-center' disabled={submitting}
            onClick={() => { setCredentials(DEMO); signIn(DEMO) }}>
            Dùng tài khoản demo
          </Button>
        )}
      </form>
    </AuthLayout>
  )
}

export default LoginPage
