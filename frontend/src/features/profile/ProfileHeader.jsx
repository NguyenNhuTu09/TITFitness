import { useRef, useState } from 'react'
import { Camera, KeyRound, Pencil, ShieldCheck, Trash2 } from 'lucide-react'
import { errorMessage } from '../../api/client'
import { mediaApi, userApi } from '../../api/endpoints'
import { useAuth } from '../../Context/useAuth'
import { formatDate } from '../../Components/Utils/format'
import { Avatar, Button, Card, Menu, StatusBadge, useToast } from '../../ui'
import { EditProfileModal, PasswordModal } from './AccountModals'

const MAX_BYTES = 5 * 1024 * 1024

/** Photo, name and, on your own profile, the buttons to change them. */
export const ProfileHeader = ({ profile, own }) => {
  const { reloadUser } = useAuth()
  const toast = useToast()
  const fileRef = useRef(null)
  const [uploading, setUploading] = useState(false)
  const [dialog, setDialog] = useState(null)

  const setAvatar = async (avatar) => {
    await userApi.updateMe({ avatar })
    await reloadUser()
  }

  const upload = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > MAX_BYTES) {
      toast('Chọn ảnh JPEG, PNG hoặc WebP, tối đa 5 MB', { tone: 'danger' })
      return
    }
    setUploading(true)
    try {
      await setAvatar(await mediaApi.uploadImage(file))
      toast('Đã đổi ảnh đại diện')
    } catch (err) {
      toast(errorMessage(err), { tone: 'danger' })
    } finally {
      setUploading(false)
    }
  }

  const name = profile.lastFirstName ?? profile.userName
  return (
    <Card className='flex flex-col gap-5 p-5 sm:flex-row sm:items-center'>
      <div className='relative self-start'>
        <Avatar src={profile.avatar} name={name} size='xl' />
        {own && (
          <>
            <input ref={fileRef} type='file' accept='image/jpeg,image/png,image/webp' className='sr-only' tabIndex={-1} onChange={upload} />
            <Menu label='Ảnh đại diện'
              items={[
                { label: 'Tải ảnh mới', icon: Camera, onSelect: () => fileRef.current?.click() },
                ...(profile.avatar ? [{
                  label: 'Gỡ ảnh', icon: Trash2, danger: true,
                  onSelect: () => setAvatar('').catch((err) => toast(errorMessage(err), { tone: 'danger' })),
                }] : []),
              ]}
              trigger={(props) => (
                <Button {...props} size='icon' variant='secondary' loading={uploading} aria-label='Đổi ảnh đại diện'
                  className='absolute -right-1 -bottom-1 size-8 rounded-full shadow-card'>
                  {!uploading && <Camera className='size-4' aria-hidden />}
                </Button>
              )} />
          </>
        )}
      </div>
      <div className='min-w-0 flex-1'>
        <div className='flex flex-wrap items-center gap-2'>
          <h1 className='truncate text-2xl font-semibold tracking-tight text-ink'>{name}</h1>
          {profile.role === 'Admin' && <StatusBadge tone='accent' icon={ShieldCheck}>Quản trị viên</StatusBadge>}
        </div>
        <p className='text-sm text-muted'>@{profile.userName}</p>
        {own && (
          <p className='mt-1 text-sm text-muted'>
            {profile.email}{profile.createdAt && ` · Tham gia ${formatDate(profile.createdAt)}`}
          </p>
        )}
      </div>
      {own && (
        <div className='flex flex-wrap gap-2'>
          <Button variant='secondary' onClick={() => setDialog('profile')}><Pencil className='size-4' aria-hidden />Sửa hồ sơ</Button>
          <Button variant='ghost' onClick={() => setDialog('password')}><KeyRound className='size-4' aria-hidden />Đổi mật khẩu</Button>
        </div>
      )}
      {own && <EditProfileModal open={dialog === 'profile'} onClose={() => setDialog(null)} user={profile} />}
      {own && <PasswordModal open={dialog === 'password'} onClose={() => setDialog(null)} />}
    </Card>
  )
}
