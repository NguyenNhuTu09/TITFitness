import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Ban, Camera, Heart, KeyRound, Lock, MoreHorizontal, Pencil, ShieldCheck, Trash2 } from 'lucide-react'
import { errorMessage } from '../../api/client'
import { mediaApi, userApi } from '../../api/endpoints'
import { useAuth } from '../../Context/useAuth'
import { formatDate } from '../../Components/Utils/format'
import { formatNumber } from '../../lib/format'
import { useBlock } from '../../api/queries'
import { Avatar, Button, Card, ConfirmDialog, Menu, StatusBadge, useToast } from '../../ui'
import { FollowButton } from '../social/FollowButton'
import { EditProfileModal, PasswordModal } from './AccountModals'

/** "12 người theo dõi": opens the list, or shows a lock when the person hides it. */
const CountButton = ({ value, label, locked, onClick }) => {
  const content = (
    <>
      <span className='font-semibold text-ink tabular-nums'>{value == null ? '–' : formatNumber(value)}</span>
      <span className='text-muted'>{label}</span>
      {locked && <Lock className='size-3.5 text-muted' aria-label='đang ẩn' />}
    </>
  )
  if (locked || !onClick) return <span className='inline-flex items-center gap-1 text-sm'>{content}</span>
  return (
    <button type='button' onClick={onClick}
      className='inline-flex items-center gap-1 rounded-lg text-sm hover:underline focus-visible:outline-2'>
      {content}
    </button>
  )
}

const MAX_BYTES = 5 * 1024 * 1024

/** Follow button plus a "…" menu to block; once blocked, a single "Bỏ chặn" button. */
const OtherActions = ({ social, name }) => {
  const toast = useToast()
  const blockMutation = useBlock()
  const [confirm, setConfirm] = useState(false)
  const { blocked, followState, followsYou } = social.relationship

  const setBlocked = (block) => blockMutation.mutate({ userId: social.id, block }, {
    onSuccess: () => {
      setConfirm(false)
      toast(block ? `Đã chặn ${name}` : `Đã bỏ chặn ${name}`)
    },
    onError: (error) => toast(errorMessage(error), { tone: 'danger' }),
  })

  if (blocked) {
    return (
      <Button variant='secondary' loading={blockMutation.isPending} onClick={() => setBlocked(false)} className='self-start sm:self-center'>
        Bỏ chặn
      </Button>
    )
  }
  return (
    <div className='flex items-center gap-2 self-start sm:self-center'>
      <FollowButton userId={social.id} name={name} followState={followState}
        followsYou={followsYou} privateAccount={social.privateAccount} />
      <Menu label={`Tuỳ chọn cho ${name}`}
        items={[{ label: 'Chặn', icon: Ban, danger: true, onSelect: () => setConfirm(true) }]}
        trigger={(props) => (
          <Button {...props} size='icon' variant='ghost' aria-label={`Tuỳ chọn cho ${name}`}>
            <MoreHorizontal className='size-4' aria-hidden />
          </Button>
        )} />
      <ConfirmDialog open={confirm} onClose={() => setConfirm(false)} onConfirm={() => setBlocked(true)}
        loading={blockMutation.isPending} confirmLabel='Chặn' title={`Chặn ${name}?`}
        description={`Hai bạn sẽ bỏ theo dõi nhau. ${name} sẽ không xem được trang cá nhân, nội dung và kế hoạch của bạn, và không được báo là đã bị chặn. Bạn có thể bỏ chặn trong Quyền riêng tư.`} />
    </div>
  )
}

/**
 * Photo, name, bio and follow counts. On your own profile: buttons to change them; on someone else's: follow.
 * `social` is the ProfileResponse (counts, relationship, canView); `onOpenList('followers' | 'following')`.
 */
export const ProfileHeader = ({ profile, social, own, onOpenList }) => {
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
    <Card className='flex flex-col gap-5 p-5 sm:flex-row sm:items-start'>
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
        <p className='flex flex-wrap items-center gap-x-2 text-sm text-muted'>
          <span>@{profile.userName}</span>
          {social?.privateAccount && <span className='inline-flex items-center gap-1'><Lock className='size-3.5' aria-hidden />Tài khoản riêng tư</span>}
          {!own && social?.relationship.followsYou && <StatusBadge>Theo dõi bạn</StatusBadge>}
        </p>
        {(social?.bio ?? profile.bio) && <p className='mt-2 max-w-prose text-sm whitespace-pre-line text-ink'>{social?.bio ?? profile.bio}</p>}
        <div className='mt-3 flex flex-wrap items-center gap-x-4 gap-y-1'>
          <CountButton value={social?.counts.followers} label='người theo dõi' locked={social && !social.canView.followLists}
            onClick={social && (() => onOpenList('followers'))} />
          <CountButton value={social?.counts.following} label='đang theo dõi' locked={social && !social.canView.followLists}
            onClick={social && (() => onOpenList('following'))} />
          <span className='inline-flex items-center gap-1 text-sm'>
            <Heart className='size-3.5 text-muted' aria-hidden />
            <span className='font-semibold text-ink tabular-nums'>{social ? formatNumber(social.counts.likesReceived) : '–'}</span>
            <span className='text-muted'>lượt thích</span>
          </span>
        </div>
        {own && (
          <p className='mt-2 text-xs text-muted'>
            {profile.email}{profile.createdAt && ` · Tham gia ${formatDate(profile.createdAt)}`}
          </p>
        )}
      </div>
      {own && (
        <div className='flex flex-wrap gap-2 sm:flex-col sm:items-stretch'>
          <Button variant='secondary' onClick={() => setDialog('profile')}><Pencil className='size-4' aria-hidden />Sửa hồ sơ</Button>
          <Button as={Link} to='/app/settings/privacy' variant='ghost'><Lock className='size-4' aria-hidden />Quyền riêng tư</Button>
          <Button variant='ghost' onClick={() => setDialog('password')}><KeyRound className='size-4' aria-hidden />Đổi mật khẩu</Button>
        </div>
      )}
      {!own && social && !social.relationship.self && <OtherActions social={social} name={name} />}
      {own && <EditProfileModal open={dialog === 'profile'} onClose={() => setDialog(null)} user={profile} />}
      {own && <PasswordModal open={dialog === 'password'} onClose={() => setDialog(null)} />}
    </Card>
  )
}
