import { useState } from 'react'
import './home.scss'
import { Link } from 'react-router-dom'
import Calendar from 'react-calendar'
import 'react-calendar/dist/Calendar.css'
import { IoIosCreate } from 'react-icons/io'
import { GrPlan } from 'react-icons/gr'
import { MdPendingActions } from 'react-icons/md'
import { GiSettingsKnobs } from 'react-icons/gi'

import { useAuth } from '../../Context/useAuth'
import { exerciseApi, foodApi, planApi } from '../../api/endpoints'
import useFetch from '../../Components/Hooks/useFetch'
import Loading from '../../Components/Common/Loading'
import { EXERCISE_PLACEHOLDER, FOOD_PLACEHOLDER, LOGO_URL, avatarOf, fallbackTo, placeholder } from '../../Components/Utils/images'
import { PLAN_STATUS_LABEL, formatDate } from '../../Components/Utils/format'

const INTRO_IMAGES = [
  placeholder('Tập luyện', { width: 190, height: 370 }),
  placeholder('Dinh dưỡng', { width: 190, height: 370, color: '#624761' }),
  placeholder('Kế hoạch', { width: 190, height: 370, color: '#749BC2' }),
  placeholder('Sống khỏe mỗi ngày', { width: 600, height: 450 }),
]
const GOAL_ICON = { fontSize: 56, color: '#4682A9' }
const newestFirst = (a, b) => String(b.createdAt).localeCompare(String(a.createdAt))

const Arrow = () => <span className='material-symbols-outlined' style={{ fontSize: 16, verticalAlign: 'middle' }}>arrow_forward</span>

const Home = () => {
  const { user } = useAuth()
  const [showIntro, setShowIntro] = useState(true)
  const { data, loading, error } = useFetch(async () => {
    const [foods, exercises, plans] = await Promise.all([foodApi.findAll(), exerciseApi.findAll(), planApi.findMine()])
    return { foods, exercises, plans }
  }, [], { foods: [], exercises: [], plans: [] })

  const topFoods = [...data.foods].sort((a, b) => b.likeCount - a.likeCount).slice(0, 10)
  const newFoods = [...data.foods].sort(newestFirst).slice(0, 3)
  const newExercises = [...data.exercises].sort(newestFirst).slice(0, 3)
  const currentPlan = data.plans.find((plan) => plan.status === 'IN_PROGRESS') ?? data.plans[0]

  const tab = (label, intro) => (
    <li className='nav-link' onClick={() => setShowIntro(intro)}>
      <button type='button' className={showIntro === intro ? 'active_link' : ''}>{label}</button>
    </li>
  )

  return (
    <div className='page-home d-flex flex-column'>
      <div className='nav-home d-flex flex-row'>
        {tab('Giới thiệu', true)}
        {tab('Trang chủ', false)}
      </div>
      {showIntro ? (
        <div className='introduction d-flex flex-column'>


          <div className='title d-flex flex-row justify-content-center'>
            <div className='title-logo d-flex flex-column'>
              <div className='tieude d-flex flex-row align-items-center'>
                <img src={LOGO_URL} alt='TITFitness' />
                <p className='fs-1 fw-bold'>TITFitness</p>
              </div>

              <p className='title-thf fs-4 fw-bold'>Healthy Habits Today for a Better Tomorrow</p>
              <p className='title-thf fs-5 fw-normal'>Thay đổi cuộc sống của bạn với lối sống lành mạnh</p>
              <p className='title-thf fs-5 fw-bold'>Chào mừng bạn đến với chúng tôi</p>

              
            </div>

            <div className='title-video d-flex flex-row justify-content-center'>
              <div className='title-1'>
                <img src={INTRO_IMAGES[0]} alt='' />
              </div>

              <div className='title-2'>
                <img src={INTRO_IMAGES[1]} alt='' />
              </div>

              <div className='title-3'>
                <img src={INTRO_IMAGES[2]} alt='' />
              </div>
            </div> 
          </div>

          <div className='logo-four d-flex flex-column align-items-center'>
            <p className='fs-5 fw-bold'>4 mục tiêu chính của T.H.F</p>
            <div className='d-flex flex-row'>

              <div className='logo-1 d-flex flex-column align-items-center'>
                  <span className='material-symbols-outlined' style={GOAL_ICON}>fitness_center</span>
                  <p>Tập luyện</p>
                </div>
                <div className='logo-1 d-flex flex-column align-items-center'>
                  <span className='material-symbols-outlined' style={GOAL_ICON}>event_note</span>
                  <p>Tạo kế hoạch</p>
                </div>
                <div className='logo-1 d-flex flex-column align-items-center'>
                  <span className='material-symbols-outlined' style={GOAL_ICON}>school</span>
                  <p>Học tập</p>
                </div>
                <div className='logo-1 d-flex flex-column align-items-center'>
                  <span className='material-symbols-outlined' style={GOAL_ICON}>nutrition</span>
                  <p>Dinh dưỡng</p>
                </div>
            </div>
          </div>


            <div className='intro-web-1 d-flex flex-row justify-content-between'>
              <div className='intro-web d-flex flex-column'>
              <p className='fs-5 fw-bold'>Khám phá thực đơn Healthy của T.H.F</p>
              <p className='note'>Cung cấp cho bạn kiến thức về cách chế biến các món ăn tốt cho sức khỏe</p>
                <p className='number-1 fs-6 fw-bold'>1</p>
                <p className='tit-1 fs-6 fw-bold'>Thực đơn phong phú</p>
                <p className='note'>Gồm các món ăn healthy đơn giản, phù hợp với người Việt Nam. Tránh xa đồ ăn nhanh, thực phẩm chứa nhiều đường. 
                Tối ưu lượng Calo của thực đơn.</p>
                <p className='number-2 fs-6 fw-bold'>2</p>
                <p className='tit-1 fs-6 fw-bold'>Xác định lượng calo của từng món ăn</p>
                <p className='note'>Có đơn vị cụ thể của các thành phần tạo ra món ăn trong thực đơn, lượng Calo của thành phần, cách chế biến, tác giả đã
                tạo ra.</p>
                <p className='number-3 fs-6 fw-bold'>3</p>
                <p className='tit-1 fs-6 fw-bold'>Các bài tập thể hình hiệu quả</p>
                <p className='note'>Phân chia thời gian tập luyện của các bài tập khác khau, có chi tiết lượng Calo đốt cháy trong một khoảng thời gian nhất định.</p>
              </div>
              <div className='intro-image'>
                <img src={INTRO_IMAGES[3]} alt='' />
              </div>
            </div>

          <div className='intro-web-2 d-flex flex-column'>
            <p className='intro-title fs-5 fw-bold'>Kế hoạch thực hiện</p>
            <div className='intro-plan d-flex flex-row justify-content-between'>
              <div className='intro-plan-1 d-flex flex-column'>
                <p className='fs-4 icons'><IoIosCreate/></p>
                <p className='text-icons fs-6 fw-bold'>Đo chỉ số</p>
                <p className='note-icons'>Xác định tình trạng cơ thể trước khi bắt đầu.</p>
              </div>

              <div className='intro-plan-2 d-flex flex-column'>
                <p className='fs-4 icons'><GrPlan/></p>
                <p className='text-icons fs-6 fw-bold'>Tạo kế hoạch</p>
                <p className='note-icons'>Dựa vào bài tập, thực đơn, tạo ra kế hoạch cho riêng bạn.</p>
              </div>

              <div className='intro-plan-3 d-flex flex-column'>
                <p className='fs-4 icons'><MdPendingActions/></p>
                <p className='text-icons fs-6 fw-bold'>Bắt đầu thực hiện</p>
                <p className='note-icons'>Ghi rõ các vấn đề, khó khăn đang gặp phải</p>
              </div>

              <div className='intro-plan-4 d-flex flex-column'>
                <p className='fs-4 icons'><GiSettingsKnobs/></p>
                <p className='text-icons fs-6 fw-bold'>Trao đổi</p>
                <p className='note-icons'>Chỉnh sửa, cập nhật kế hoạch, giải quyết khó khăn</p>
              </div>


            </div>
          </div>


      </div>  
      ) : (
        <div className='Home d-flex flex-column'>
          {loading && <Loading />}
          {error && <p className='text-danger'>{error}</p>}
          <div className='header d-flex flex-row'>
            <div className='rank'>
              <p className='fs-4 fw-bold'>Bảng xếp hạng món ăn:</p>
              <table className='table table-bordered table-sm bang-xep-hang'>
                <thead>
                  <tr><th>STT</th><th>Món ăn</th><th>Tác giả</th><th>❤</th></tr>
                </thead>
                <tbody>
                  {topFoods.map((food, index) => (
                    <tr key={food.id}>
                      <td>{index + 1}</td>
                      <td><Link to={`/app/menu/${food.id}`}>{food.nameFood}</Link></td>
                      <td>{food.author?.userName ?? '—'}</td>
                      <td>{food.likeCount}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className='header-2 d-flex flex-column'>
              <div className='calendar d-flex flex-row'>
                <Calendar locale='vi-VN' />
                <div className='infor-app d-flex flex-column'>
                  <Link className='link infor-01 d-flex flex-row' to={`/app/user/${user.id}`}>
                    <img className='tu-img' src={avatarOf(user)} alt={user.userName} />
                    <div className='d-flex flex-column'>
                      <p className='fs-5 fw-bold'>{user.lastFirstName}</p>
                      <p className='fs-6'>{user.role === 'Admin' ? 'Quản trị viên' : 'Người dùng'}</p>
                    </div>
                  </Link>
                  <div className='plan-now d-flex flex-column'>
                    {currentPlan ? (
                      <Link className='link' to={`/app/user/plan/create/${currentPlan.id}`}>
                        <p className='fw-bold'>{currentPlan.planName}</p>
                        <p className='d-flex flex-row justify-content-between'>Bắt đầu<span>{formatDate(currentPlan.dayStart)}</span></p>
                        <div className='status fw-bold'>{PLAN_STATUS_LABEL[currentPlan.status] ?? currentPlan.status}</div>
                      </Link>
                    ) : (
                      <Link className='link' to='/app/user/plan'><p className='fw-bold'>+ Tạo kế hoạch đầu tiên</p></Link>
                    )}
                  </div>
                </div>
              </div>
              <p className='fs-6 fw-bold'>Kế hoạch của bạn</p>
              <div className='news d-flex flex-row'>
                {data.plans.length === 0 && <p>Chưa có kế hoạch nào.</p>}
                {data.plans.slice(0, 2).map((plan) => (
                  <div className='food-menu' key={plan.id}>
                    <div className='image-food position-relative'>
                      <img src={placeholder(plan.planName, { color: '#749BC2' })} alt='' />
                    </div>
                    <div className='detail-food'>
                      <p className='caterogy d-flex flex-row justify-content-end fw-bold'>{plan.planName}</p>
                      <p className='food-name d-flex flex-row justify-content-between'>Bắt đầu<span>{formatDate(plan.dayStart)}</span></p>
                      <p className='calo d-flex flex-row justify-content-between'>{formatDate(plan.dayEnd)}
                        <Link className='link' to={`/app/user/plan/create/${plan.id}`}>Chi tiết <Arrow /></Link>
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className='new-food-exercise d-flex flex-column'>
            <p className='title-fx fs-6 fw-bold'>Món ăn mới:</p>
            <div className='food d-flex flex-row'>
              {newFoods.map((food) => (
                <div key={food.id} className='food-menu'>
                  <div className='image-food position-relative'>
                    <img src={food.imageFood || FOOD_PLACEHOLDER} onError={fallbackTo(FOOD_PLACEHOLDER)} alt={food.nameFood} />
                  </div>
                  <div className='detail-food'>
                    <p className='caterogy d-flex flex-row justify-content-end'><span>{food.likeCount} ❤</span></p>
                    <p className='caterogy d-flex flex-row justify-content-end'>{food.typeFood}</p>
                    <p className='food-name fw-bold d-flex flex-row justify-content-between'>{food.nameFood}<span>{food.ration} phần</span></p>
                    <p className='calo d-flex flex-row justify-content-between'>{food.calo} Calo
                      <Link className='link' to={`/app/menu/${food.id}`}>Chi tiết <Arrow /></Link>
                    </p>
                  </div>
                </div>
              ))}
            </div>
            <p className='title-fx fs-6 fw-bold'>Bài tập mới:</p>
            <div className='food d-flex flex-row'>
              {newExercises.length === 0 && !loading && <p>Chưa có bài tập nào.</p>}
              {newExercises.map((exercise) => (
                <div key={exercise.id} className='food-menu'>
                  <div className='image-food position-relative'>
                    <img src={exercise.imageExer || EXERCISE_PLACEHOLDER} onError={fallbackTo(EXERCISE_PLACEHOLDER)} alt={exercise.nameExer} />
                  </div>
                  <div className='detail-food'>
                    <p className='caterogy d-flex flex-row justify-content-end'>{exercise.difficulty}</p>
                    <p className='caterogy d-flex flex-row justify-content-end'>{exercise.typeExer}</p>
                    <p className='food-name fw-bold d-flex flex-row justify-content-between'>{exercise.nameExer}<span>{exercise.time} phút</span></p>
                    <p className='calo d-flex flex-row justify-content-between'>-{exercise.calo} Calo</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
export default Home
