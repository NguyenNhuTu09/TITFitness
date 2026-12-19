import { useState } from 'react'
import './user.scss'
import { useAuth } from '../../Context/useAuth'
import { exerciseApi, foodApi, planApi } from '../../api/endpoints'
import useFetch from '../../Components/Hooks/useFetch'
import NavbarTwo from '../../Components/Common/NavbarTwo/NavbarTwo'
import ProfileTabs from '../../Components/Profile/ProfileTabs'
import { avatarOf } from '../../Components/Utils/images'
import { formatDate } from '../../Components/Utils/format'

const SECTIONS = [
  { key: 'home', className: 'home-icon', icon: 'location_away', label: 'Tổng quan' },
  { key: 'info', className: 'history-icon', icon: 'badge', label: 'Thông tin' },
]

/** The logged-in user's own profile. */
const User = () => {
  const { user } = useAuth()
  const [section, setSection] = useState('home')

  const { data, loading, error } = useFetch(async () => {
    const [plans, foods, exercises] = await Promise.all([planApi.findMine(), foodApi.findAll(), exerciseApi.findAll()])
    return {
      plans,
      foods: foods.filter((food) => food.author?.id === user.id),
      exercises: exercises.filter((exercise) => exercise.author?.id === user.id),
    }
  }, [user.id], { plans: [], foods: [], exercises: [] })

  return (
    <div className='User d-flex flex-column'>
      <NavbarTwo />
      <div className='ssss d-flex flex-row justify-content-start align-items-center'>
        <p className='title-setting'>Tài khoản</p>
      </div>
      <div className='information-user d-flex flex-row'>
        <div className='nav-user d-flex flex-column'>
          {SECTIONS.map(({ key, className, icon, label }) => (
            <p key={key} role='button' className={`${className} d-flex flex-row align-items-center`} onClick={() => setSection(key)}
              style={{ color: section === key ? 'white' : '#624761', background: section === key ? '#4682A9' : 'none' }}>
              <span className='material-symbols-outlined'>{icon}</span>{label}
            </p>
          ))}
        </div>

        <div className='infor-user d-flex flex-column'>
          <div className='infor d-flex flex-row align-items-center'>
            <img src={avatarOf(user)} alt={user.userName} />
            <div className='title-info'>
              <p className='fs-5 fw-bold d-flex flex-row align-items-center'>
                {user.lastFirstName}
                {user.role === 'Admin' && <span className='authen material-symbols-outlined' title='Quản trị viên'>verified</span>}
              </p>
              <p className='fs-6'>{user.userName}</p>
            </div>
          </div>
          {error && <p className='text-danger'>{error}</p>}
          {section === 'home' ? (
            <ProfileTabs plans={data.plans} foods={data.foods} exercises={data.exercises} loading={loading} />
          ) : (
            <dl className='mt-3'>
              <dt>Email</dt><dd>{user.email}</dd>
              {user.birthDate && (<><dt>Ngày sinh</dt><dd>{formatDate(user.birthDate)}</dd></>)}
              {user.gender && (<><dt>Giới tính</dt><dd>{user.gender}</dd></>)}
              {user.phone && (<><dt>Số điện thoại</dt><dd>{user.phone}</dd></>)}
              {user.address && (<><dt>Địa chỉ</dt><dd>{user.address}</dd></>)}
              <dt>Tham gia</dt><dd>{formatDate(user.createdAt)}</dd>
            </dl>
          )}
        </div>
      </div>
    </div>
  )
}
export default User
