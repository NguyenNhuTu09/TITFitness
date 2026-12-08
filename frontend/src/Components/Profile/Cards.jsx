import { Link } from 'react-router-dom'
import { EXERCISE_PLACEHOLDER, FOOD_PLACEHOLDER, fallbackTo } from '../Utils/images'
import { PLAN_STATUS_LABEL, formatDate } from '../Utils/format'

export const FoodCard = ({ food }) => (
  <div className='food-items-final d-flex flex-column'>
    <div className='infor-food d-flex flex-row justify-content-between'>
      <div className='image-food'>
        <img src={food.imageFood || FOOD_PLACEHOLDER} onError={fallbackTo(FOOD_PLACEHOLDER)} alt={food.nameFood} />
      </div>
      <div className='infor-desc d-flex flex-column'>
        <div className='d-flex flex-row justify-content-end'><p className='name-food fw-bold'>{food.nameFood}</p></div>
        <div className='d-flex flex-row justify-content-end'><p className='calo-food'><span>{food.calo}</span>Calo</p></div>
        <div className='d-flex flex-row justify-content-end'><p className='type-food'>{food.typeFood}</p></div>
        <div className='d-flex flex-row justify-content-end'>
          <p className='like-food d-flex flex-row align-items-center'>{food.likeCount}<span className='material-symbols-outlined like'>favorite</span></p>
        </div>
      </div>
    </div>
    <div className='control-food d-flex flex-row justify-content-between'>
      <Link className='link' to={`/app/menu/${food.id}`}>Chi tiết</Link>
    </div>
  </div>
)

export const ExerciseCard = ({ exercise }) => (
  <div className='food-items-final d-flex flex-column'>
    <div className='infor-food d-flex flex-row justify-content-between'>
      <div className='image-food'>
        <img src={exercise.imageExer || EXERCISE_PLACEHOLDER} onError={fallbackTo(EXERCISE_PLACEHOLDER)} alt={exercise.nameExer} />
      </div>
      <div className='infor-desc d-flex flex-column'>
        <div className='d-flex flex-row justify-content-end'><p className='name-food fw-bold'>{exercise.nameExer}</p></div>
        <div className='d-flex flex-row justify-content-end'><p className='calo-food'><span>-{exercise.calo}</span>Calo</p></div>
        <div className='d-flex flex-row justify-content-end'><p className='type-food'>{exercise.typeExer} · {exercise.time} phút</p></div>
      </div>
    </div>
  </div>
)

export const PlanCard = ({ plan }) => (
  <Link className='link plan-1' to={`/app/user/plan/create/${plan.id}`}>
    <p className='d-flex flex-row justify-content-between align-items-center fw-bold'>{plan.planName}</p>
    <p className='d-flex flex-row justify-content-between align-items-center'>Bắt đầu <span>{formatDate(plan.dayStart)}</span></p>
    <p className='d-flex flex-row justify-content-between align-items-center'>Kết thúc<span>{formatDate(plan.dayEnd)}</span></p>
    <div className='status-plan'>
      <p className='title-status'>{PLAN_STATUS_LABEL[plan.status] ?? plan.status}</p>
    </div>
  </Link>
)
