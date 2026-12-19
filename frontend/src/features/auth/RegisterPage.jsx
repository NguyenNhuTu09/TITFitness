import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { errorMessage } from '../../api/client'
import { useAuth } from '../../Context/useAuth'
import { Button, Field, Input, PasswordInput } from '../../ui'
import { AuthLayout } from './AuthLayout'

/** Account details only; body data and goals come right after, in the onboarding. */
const RegisterPage = () => {
  const { user, register } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ lastFirstName: '', userName: '', email: '', password: '', confirmPassword: '' })
  const [error, setError] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  if (user && !submitting) return <Navigate to='/app/home' replace />

  const set = (field) => (event) => setForm((current) => ({ ...current, [field]: event.target.value }))
  const mismatch = form.confirmPassword && form.password !== form.confirmPassword

  const submit = async (event) => {
    event.preventDefault()
    if (mismatch) return
    setSubmitting(true)
    setError(null)
    try {
      const { confirmPassword: _confirm, ...body } = form
      await register({ ...body, lastFirstName: body.lastFirstName.trim(), userName: body.userName.trim() })
      navigate('/onboarding', { replace: true })
    } catch (err) {
      setError(errorMessage(err))
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout title='Tạo tài khoản' description='Miễn phí. Sau bước này, bạn nhập vài chỉ số để app tính calo mục tiêu.'
      footer={<>Đã có tài khoản? <Link to='/login' className='font-medium text-ink underline'>Đăng nhập</Link></>}>
      <form onSubmit={submit} className='flex flex-col gap-4'>
        {error && <p role='alert' className='rounded-xl bg-danger-soft px-3 py-2 text-sm whitespace-pre-line text-danger'>{error}</p>}
        <Field label='Họ và tên'>
          {(props) => <Input {...props} required maxLength={100} autoComplete='name' autoFocus placeholder='Nguyễn Minh Anh'
            value={form.lastFirstName} onChange={set('lastFirstName')} />}
        </Field>
        <Field label='Tên người dùng' hint='Hiện trên món ăn và bài tập bạn chia sẻ.'>
          {(props) => <Input {...props} required maxLength={50} autoComplete='username' placeholder='minhanh'
            value={form.userName} onChange={set('userName')} />}
        </Field>
        <Field label='Email'>
          {(props) => <Input {...props} type='email' required autoComplete='email' placeholder='ban@vidu.com'
            value={form.email} onChange={set('email')} />}
        </Field>
        <Field label='Mật khẩu' hint='Ít nhất 8 ký tự.'>
          {(props) => <PasswordInput {...props} required minLength={8} maxLength={72} autoComplete='new-password'
            value={form.password} onChange={set('password')} />}
        </Field>
        <Field label='Nhập lại mật khẩu' error={mismatch ? 'Mật khẩu nhập lại không khớp' : null}>
          {(props) => <PasswordInput {...props} required autoComplete='new-password'
            value={form.confirmPassword} onChange={set('confirmPassword')} />}
        </Field>
        <Button type='submit' size='lg' loading={submitting} disabled={Boolean(mismatch)} className='justify-center'>Tạo tài khoản</Button>
      </form>
    </AuthLayout>
  )
}

export default RegisterPage
