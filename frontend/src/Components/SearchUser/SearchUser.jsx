import './searchUser.scss'
import { useNavigate, useParams } from 'react-router-dom'
import { exerciseApi, foodApi, userApi } from '../../api/endpoints'
import useFetch from '../Hooks/useFetch'
import Loading from '../Common/Loading'
import NavbarTwo from '../Common/NavbarTwo/NavbarTwo'
import ProfileTabs from '../Profile/ProfileTabs'
import { avatarOf } from '../Utils/images'

/** Another user's public profile: their recipes and exercises (plans are private). */
const SearchUser = () => {
  const navigate = useNavigate()
  const { id } = useParams()

  const { data, loading, error } = useFetch(async () => {
    const [profile, foods, exercises] = await Promise.all([userApi.findById(id), foodApi.findAll(), exerciseApi.findAll()])
    return {
      profile,
      foods: foods.filter((food) => food.author?.id === id),
      exercises: exercises.filter((exercise) => exercise.author?.id === id),
    }
  }, [id])

  return (
    <div className='SearchUser d-flex flex-column'>
      <NavbarTwo />
      <p className='d-flex flex-row align-items-center p-3 m-0' role='button' onClick={() => navigate(-1)}>
        <span className='material-symbols-outlined'>arrow_back</span>Quay lại
      </p>
      {loading && <Loading />}
      {error && <p className='text-danger p-3'>{error}</p>}
      {data && (
        <div className='information-user d-flex flex-row'>
          <div className='infor-user d-flex flex-column'>
            <div className='infor d-flex flex-row align-items-center'>
              <img src={avatarOf(data.profile)} alt={data.profile.userName} />
              <div className='title-info'>
                <p className='fs-5 fw-bold d-flex flex-row align-items-center'>{data.profile.lastFirstName}</p>
                <p className='fs-6'>{data.profile.userName}</p>
              </div>
            </div>
            <ProfileTabs plans={null} foods={data.foods} exercises={data.exercises} loading={false} />
          </div>
        </div>
      )}
    </div>
  )
}
export default SearchUser
