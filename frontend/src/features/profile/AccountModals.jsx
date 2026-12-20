import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { errorMessage } from '../../api/client'
import { userApi } from '../../api/endpoints'
import { keys } from '../../api/queries'
import { useAuth } from '../../Context/useAuth'
import { Button, Field, Input, Modal, PasswordInput, Select, Textarea, useToast } from '../../ui'
import { GENDERS } from '../onboarding/bodyOptions'

const ProfileForm = ({ user, onClose }) => {
  const { reloadUser } = useAuth()
  const toast = useToast()
  const queryClient = useQueryClient()
  const [form, setForm] = useState({
    lastFirstName: user.lastFirstName ?? '',
    userName: user.userName ?? '',
    birthDate: user.birthDate ?? '',
    gender: user.gender ?? '',
    phone: user.phone ?? '',
    address: user.address ?? '',
    bio: user.bio ?? '',
  })
  const [error, setError] = useState(null)
  const [saving, setSaving] = useState(false)
  const set = (field) => (event) => setForm((current) => ({ ...current, [field]: event.target.value }))

  const submit = async (event) => {
    event.preventDefault()
    setSaving(true)
    setError(null)
    try {
      // Empty strings clear phone, gender and address; birth date can only be changed, not cleared.
      await userApi.updateMe({ ...form, birthDate: form.birthDate || undefined, bio: form.bio.trim() || null })
      await reloadUser()
      queryClient.invalidateQueries({ queryKey: keys.social.all })
      toast('Đã lưu hồ sơ')
      onClose()
    } catch (err) {
      setError(errorMessage(err))
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className='flex flex-col gap-4'>
      <div className='grid gap-3 sm:grid-cols-2'>
        <Field label='Họ và tên'>
          {(props) => <Input {...props} required maxLength={100} value={form.lastFirstName} onChange={set('lastFirstName')} />}
        </Field>
        <Field label='Tên người dùng'>
          {(props) => <Input {...props} required maxLength={50} value={form.userName} onChange={set('userName')} />}
        </Field>
        <Field label='Ngày sinh'>
          {(props) => <Input {...props} type='date' max={new Date().toLocaleDateString('sv-SE')} value={form.birthDate} onChange={set('birthDate')} />}
        </Field>
        <Field label='Giới tính'>
          {(props) => (
            <Select {...props} value={form.gender} onChange={set('gender')}>
              <option value=''>Không nói</option>
              {GENDERS.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
            </Select>
          )}
        </Field>
        <Field label='Số điện thoại'>
          {(props) => <Input {...props} type='tel' pattern='\+?[0-9 ]{8,15}' value={form.phone} onChange={set('phone')} />}
        </Field>
        <Field label='Địa chỉ'>
          {(props) => <Input {...props} maxLength={255} value={form.address} onChange={set('address')} />}
        </Field>
        <Field label='Tiểu sử' hint={`${form.bio.length}/160 · hiện trên trang cá nhân`} className='sm:col-span-2'>
          {(props) => <Textarea {...props} rows={2} maxLength={160} value={form.bio} onChange={set('bio')} placeholder='Vài dòng về bạn và mục tiêu tập luyện' />}
        </Field>
      </div>
      {error && <p role='alert' className='text-sm whitespace-pre-line text-danger'>{error}</p>}
      <div className='flex justify-end gap-2'>
        <Button variant='secondary' onClick={onClose}>Huỷ</Button>
        <Button type='submit' loading={saving}>Lưu</Button>
      </div>
    </form>
  )
}

export const EditProfileModal = ({ open, onClose, user }) => (
  <Modal open={open} onClose={onClose} title='Sửa hồ sơ' description={`Email đăng nhập: ${user.email}`}>
    {open && <ProfileForm user={user} onClose={onClose} />}
  </Modal>
)

const PasswordForm = ({ onClose }) => {
  const toast = useToast()
  const [form, setForm] = useState({ current: '', next: '', confirm: '' })
  const [error, setError] = useState(null)
  const [saving, setSaving] = useState(false)
  const set = (field) => (event) => setForm((value) => ({ ...value, [field]: event.target.value }))
  const mismatch = form.confirm && form.next !== form.confirm

  const submit = async (event) => {
    event.preventDefault()
    if (mismatch) return
    setSaving(true)
    setError(null)
    try {
      await userApi.changePassword(form.current, form.next)
      toast('Đã đổi mật khẩu. Các thiết bị khác đã được đăng xuất.')
      onClose()
    } catch (err) {
      const status = err?.response?.status
      const detail = err?.response?.data?.detail ?? ''
      setError(status === 401 ? 'Mật khẩu hiện tại không đúng'
        : detail.includes('different') ? 'Mật khẩu mới phải khác mật khẩu hiện tại' : errorMessage(err))
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className='flex flex-col gap-4'>
      <Field label='Mật khẩu hiện tại'>
        {(props) => <PasswordInput {...props} required autoComplete='current-password' value={form.current} onChange={set('current')} />}
      </Field>
      <Field label='Mật khẩu mới' hint='Ít nhất 8 ký tự.'>
        {(props) => <PasswordInput {...props} required minLength={8} maxLength={72} autoComplete='new-password' value={form.next} onChange={set('next')} />}
      </Field>
      <Field label='Nhập lại mật khẩu mới' error={mismatch ? 'Mật khẩu nhập lại không khớp' : null}>
        {(props) => <PasswordInput {...props} required autoComplete='new-password' value={form.confirm} onChange={set('confirm')} />}
      </Field>
      {error && <p role='alert' className='text-sm text-danger'>{error}</p>}
      <div className='flex justify-end gap-2'>
        <Button variant='secondary' onClick={onClose}>Huỷ</Button>
        <Button type='submit' loading={saving} disabled={Boolean(mismatch)}>Đổi mật khẩu</Button>
      </div>
    </form>
  )
}

export const PasswordModal = ({ open, onClose }) => (
  <Modal open={open} onClose={onClose} title='Đổi mật khẩu' description='Các phiên đăng nhập trên thiết bị khác sẽ kết thúc.'>
    {open && <PasswordForm onClose={onClose} />}
  </Modal>
)
