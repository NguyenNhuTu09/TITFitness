import { Link, useParams, useSearchParams } from 'react-router-dom'
import { Ban, Lock } from 'lucide-react'
import { errorMessage } from '../../api/client'
import { useProfile, usePublicUser } from '../../api/queries'
import { useAuth } from '../../Context/useAuth'
import { Button, EmptyState, ErrorState, Skeleton, TabPanel, Tabs } from '../../ui'
import { FollowListModal } from '../social/FollowListModal'
import { ProfilePlans } from '../social/ProfilePlans'
import { GOALS } from '../onboarding/bodyOptions'
import { BodyCard } from './BodyCard'
import { CatalogShelf } from './CatalogShelf'
import { ProfileHeader } from './ProfileHeader'
import { WeightCard } from './WeightCard'

const OTHER_TABS = [
  { value: 'posted', label: 'Món ăn & bài tập' },
  { value: 'plans', label: 'Kế hoạch' },
]

const OWN_TABS = [
  { value: 'overview', label: 'Tổng quan' },
  { value: 'posted', label: 'Đã đăng' },
  { value: 'plans', label: 'Kế hoạch' },
  { value: 'liked', label: 'Đã thích' },
  { value: 'saved', label: 'Đã lưu' },
]

/** Why someone else's content is hidden: a private account, or you blocked them. */
const Locked = ({ name, blocked }) => (blocked
  ? <EmptyState icon={Ban} title={`Bạn đã chặn ${name}`} description='Bỏ chặn để xem lại món ăn, bài tập và kế hoạch họ chia sẻ.' />
  : <EmptyState icon={Lock} title='Đây là tài khoản riêng tư' description={`Theo dõi ${name} để xem món ăn, bài tập và kế hoạch họ chia sẻ.`} />)

/** Goal, height and weight of someone who shares them (canView.body). */
const PublicBody = ({ body }) => {
  const goal = GOALS.find((g) => g.value === body.goal)?.label
  const facts = [goal && ['Mục tiêu', goal], body.heightCm && ['Chiều cao', `${body.heightCm} cm`], body.weightKg && ['Cân nặng', `${body.weightKg} kg`]].filter(Boolean)
  if (facts.length === 0) return null
  return (
    <dl className='m-0 grid grid-cols-3 gap-3 rounded-card border border-line bg-surface p-4'>
      {facts.map(([label, value]) => (
        <div key={label}>
          <dt className='text-xs text-muted'>{label}</dt>
          <dd className='m-0 text-sm font-semibold text-ink'>{value}</dd>
        </div>
      ))}
    </dl>
  )
}

/** Your own profile (body, weight, what you posted, liked and saved), or what someone else shares. */
const ProfilePage = () => {
  const { id } = useParams()
  const { user } = useAuth()
  const own = id === user.id
  const social = useProfile(id)
  // Name and photo come with the social profile; the plain public user is only a fallback if that fails.
  const notFound = social.error?.response?.status === 404
  const other = usePublicUser(!own && social.isError && !notFound ? id : null)
  const [searchParams, setSearchParams] = useSearchParams()
  const tabs = own ? OWN_TABS : OTHER_TABS
  const requested = searchParams.get('tab')
  const tab = tabs.some((t) => t.value === requested) ? requested : tabs[0].value
  const list = ['followers', 'following'].includes(searchParams.get('list')) ? searchParams.get('list') : null
  const setParam = (name, value) => setSearchParams((current) => {
    const next = new URLSearchParams(current)
    if (value) next.set(name, value)
    else next.delete(name)
    return next
  }, { replace: true })

  if (!own && (notFound || other.isError)) {
    return <div className='mx-auto max-w-3xl p-4 sm:p-6 lg:p-8'><ErrorState title='Không tìm thấy người dùng' error={errorMessage(social.error ?? other.error)} /></div>
  }
  const profile = own ? user : (social.data ?? other.data)
  const name = profile ? (profile.lastFirstName ?? profile.userName) : ''
  const canSeeContent = own || !social.data || social.data.canView.foods
  const blocked = !own && Boolean(social.data?.relationship.blocked)

  return (
    <div className='mx-auto flex max-w-5xl flex-col gap-5 p-4 sm:p-6 lg:p-8'>
      {profile ? <ProfileHeader profile={profile} social={social.data} own={own} onOpenList={(value) => setParam('list', value)} />
        : <Skeleton className='h-32 rounded-card' />}
      {profile && (
        <FollowListModal userId={id} name={name} own={own} list={list} counts={social.data?.counts}
          onChangeList={(value) => setParam('list', value)} onClose={() => setParam('list', null)} />
      )}

      {!own && social.data?.body && <PublicBody body={social.data.body} />}

      {(own || canSeeContent) && (
        <Tabs id='profile' label='Mục hồ sơ' value={tab} className='self-start overflow-x-auto'
          tabs={tabs.map((t) => ({ ...t, count: !own && t.value === 'plans' ? social.data?.counts.plans : undefined }))}
          onChange={(value) => setParam('tab', value === tabs[0].value ? null : value)} />
      )}

      <TabPanel tabsId='profile' value={tab} className='focus:outline-none'>
        {tab === 'overview' && (
          <div className='grid items-start gap-5 lg:grid-cols-2'>
            <BodyCard />
            <WeightCard />
          </div>
        )}
        {tab === 'posted' && profile && !canSeeContent && <Locked name={name} blocked={blocked} />}
        {tab === 'posted' && profile && canSeeContent && (
          <CatalogShelf key={`posted-${id}`} id='posted' params={{ author: id, sort: 'NEWEST' }}
            empty={(config) => (own ? {
              title: `Bạn chưa đăng ${config.noun} nào`,
              description: `Chia sẻ ${config.noun} của bạn để mọi người thêm vào kế hoạch.`,
              action: <Button as={Link} to={`${config.path}/new`} size='sm'>{config.kind === 'food' ? 'Đăng món ăn' : 'Đăng bài tập'}</Button>,
            } : { title: `${profile.lastFirstName ?? profile.userName} chưa đăng ${config.noun} nào` })} />
        )}
        {tab === 'plans' && profile && canSeeContent && <ProfilePlans key={`plans-${id}`} userId={id} own={own} name={name} />}
        {tab === 'plans' && profile && !canSeeContent && <Locked name={name} blocked={blocked} />}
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
