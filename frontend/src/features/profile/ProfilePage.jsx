import { Link, useParams, useSearchParams } from 'react-router-dom'
import { errorMessage } from '../../api/client'
import { usePublicUser } from '../../api/queries'
import { useAuth } from '../../Context/useAuth'
import { Button, ErrorState, Skeleton, TabPanel, Tabs } from '../../ui'
import { BodyCard } from './BodyCard'
import { CatalogShelf } from './CatalogShelf'
import { ProfileHeader } from './ProfileHeader'
import { WeightCard } from './WeightCard'

const OWN_TABS = [
  { value: 'overview', label: 'Tổng quan' },
  { value: 'posted', label: 'Đã đăng' },
  { value: 'liked', label: 'Đã thích' },
  { value: 'saved', label: 'Đã lưu' },
]

/** Your own profile (body, weight, what you posted, liked and saved), or what someone else posted. */
const ProfilePage = () => {
  const { id } = useParams()
  const { user } = useAuth()
  const own = id === user.id
  const other = usePublicUser(own ? null : id)
  const [searchParams, setSearchParams] = useSearchParams()
  const tab = own ? (searchParams.get('tab') ?? 'overview') : 'posted'

  if (!own && other.isError) {
    return <div className='mx-auto max-w-3xl p-4 sm:p-6 lg:p-8'><ErrorState title='Không tìm thấy người dùng' error={errorMessage(other.error)} /></div>
  }
  const profile = own ? user : other.data

  return (
    <div className='mx-auto flex max-w-5xl flex-col gap-5 p-4 sm:p-6 lg:p-8'>
      {profile ? <ProfileHeader profile={profile} own={own} /> : <Skeleton className='h-32 rounded-card' />}

      {own && (
        <Tabs id='profile' label='Mục hồ sơ' value={tab} tabs={OWN_TABS} className='self-start overflow-x-auto'
          onChange={(value) => setSearchParams(value === 'overview' ? {} : { tab: value }, { replace: true })} />
      )}

      <TabPanel tabsId='profile' value={tab} className='focus:outline-none'>
        {tab === 'overview' && (
          <div className='grid items-start gap-5 lg:grid-cols-2'>
            <BodyCard />
            <WeightCard />
          </div>
        )}
        {tab === 'posted' && profile && (
          <CatalogShelf key={`posted-${id}`} id='posted' params={{ author: id, sort: 'NEWEST' }}
            empty={(config) => (own ? {
              title: `Bạn chưa đăng ${config.noun} nào`,
              description: `Chia sẻ ${config.noun} của bạn để mọi người thêm vào kế hoạch.`,
              action: <Button as={Link} to={`${config.path}/new`} size='sm'>{config.kind === 'food' ? 'Đăng món ăn' : 'Đăng bài tập'}</Button>,
            } : { title: `${profile.lastFirstName ?? profile.userName} chưa đăng ${config.noun} nào` })} />
        )}
        {tab === 'liked' && (
          <CatalogShelf key='liked' id='liked' params={{ liked: true, sort: 'NEWEST' }}
            empty={(config) => ({ title: `Chưa thích ${config.noun} nào`, description: 'Bấm trái tim trong thư viện để thấy chúng ở đây.' })} />
        )}
        {tab === 'saved' && (
          <CatalogShelf key='saved' id='saved' params={{ saved: true, sort: 'NEWEST' }}
            empty={(config) => ({ title: `Chưa lưu ${config.noun} nào`, description: 'Bấm biểu tượng lưu trong thư viện để dành cho sau.' })} />
        )}
      </TabPanel>
    </div>
  )
}

export default ProfilePage
