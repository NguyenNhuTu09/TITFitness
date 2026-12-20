import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronLeft } from 'lucide-react'
import { errorMessage } from '../../api/client'
import { usePrivacy, useUpdatePrivacy } from '../../api/queries'
import { useAuth } from '../../Context/useAuth'
import { PageHeader } from '../../layout/PageHeader'
import { Button, Card, CardHeader, ErrorState, Skeleton, Switch, VisibilityPicker, useToast } from '../../ui'

const KINDS = [
  { key: 'food', label: 'Món ăn mới' },
  { key: 'exercise', label: 'Bài tập mới' },
  { key: 'plan', label: 'Kế hoạch mới' },
]

const PrivacyForm = ({ initial }) => {
  const toast = useToast()
  const save = useUpdatePrivacy()
  const [form, setForm] = useState(initial)
  const set = (field) => (value) => setForm((current) => ({ ...current, [field]: value }))
  const setDefault = (kind) => (value) =>
    setForm((current) => ({ ...current, defaultVisibility: { ...current.defaultVisibility, [kind]: value } }))
  const dirty = JSON.stringify(form) !== JSON.stringify(initial)

  const submit = (event) => {
    event.preventDefault()
    save.mutate(form, {
      onSuccess: () => toast('Đã lưu cài đặt quyền riêng tư'),
      onError: (error) => toast(errorMessage(error), { tone: 'danger' }),
    })
  }

  return (
    <form onSubmit={submit} className='flex flex-col gap-5'>
      <Card>
        <CardHeader title='Tài khoản' description='Ai có thể theo dõi bạn và thấy gì trên trang cá nhân của bạn.' />
        <div className='divide-y divide-line px-5 pb-2'>
          <Switch label='Tài khoản riêng tư' checked={form.privateAccount} onChange={set('privateAccount')}
            description='Người khác phải gửi yêu cầu và được bạn duyệt mới theo dõi được. Người chưa theo dõi chỉ thấy tên và ảnh của bạn.' />
          <Switch label='Hiện danh sách theo dõi' checked={form.showFollowLists} onChange={set('showFollowLists')}
            description='Cho người khác xem ai theo dõi bạn và bạn đang theo dõi ai. Số lượng vẫn luôn hiện.' />
          <Switch label='Hiện chỉ số cơ thể' checked={form.showBody} onChange={set('showBody')}
            description='Mục tiêu, chiều cao và cân nặng hiện trên trang cá nhân của bạn.' />
        </div>
      </Card>

      <Card>
        <CardHeader title='Mặc định khi đăng mới'
          description='Áp dụng cho nội dung bạn tạo từ giờ; bạn vẫn đổi được cho từng món, bài tập hay kế hoạch. Mục “Người theo dõi” chỉ hiện trên trang cá nhân của bạn, không hiện trong thư viện.' />
        <div className='flex flex-col gap-4 px-5 pt-2 pb-5'>
          {KINDS.map(({ key, label }) => (
            <VisibilityPicker key={key} label={label} name={`default-${key}`} value={form.defaultVisibility[key]} onChange={setDefault(key)} />
          ))}
        </div>
      </Card>

      <div className='flex justify-end gap-2'>
        <Button variant='secondary' disabled={!dirty || save.isPending} onClick={() => setForm(initial)}>Hoàn tác</Button>
        <Button type='submit' loading={save.isPending} disabled={!dirty}>Lưu thay đổi</Button>
      </div>
    </form>
  )
}

/** Settings › Privacy: private account, who sees follow lists and body, default visibility of new content. */
const PrivacyPage = () => {
  const { user } = useAuth()
  const privacy = usePrivacy()
  return (
    <div className='mx-auto flex max-w-2xl flex-col gap-5 p-4 sm:p-6 lg:p-8'>
      <Link to={`/app/user/${user.id}`} className='inline-flex items-center gap-1 self-start text-sm text-muted no-underline hover:text-ink'>
        <ChevronLeft className='size-4' aria-hidden />Hồ sơ
      </Link>
      <PageHeader title='Quyền riêng tư' description='Chọn ai được theo dõi bạn và xem những gì bạn chia sẻ.' />
      {privacy.isPending && <Skeleton className='h-96 rounded-card' />}
      {privacy.isError && <ErrorState error={errorMessage(privacy.error)} onRetry={() => privacy.refetch()} />}
      {privacy.data && <PrivacyForm key={JSON.stringify(privacy.data)} initial={privacy.data} />}
    </div>
  )
}

export default PrivacyPage
