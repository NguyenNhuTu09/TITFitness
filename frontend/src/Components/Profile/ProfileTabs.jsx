import { useState } from 'react'
import { ExerciseCard, FoodCard, PlanCard } from './Cards'
import Loading from '../Common/Loading'

const TABS = [
  { key: 'plans', className: 'plan-create', icon: 'checklist', label: 'Kế hoạch' },
  { key: 'foods', className: 'food-create', icon: 'lunch_dining', label: 'Món ăn' },
  { key: 'exercises', className: 'exer-create', icon: 'fitness_center', label: 'Bài tập' },
]

/**
 * The plans / foods / exercises tabs of a profile.
 * plans is null for other users' profiles: plans are private in the API.
 */
const ProfileTabs = ({ plans, foods, exercises, loading }) => {
  const tabs = plans ? TABS : TABS.filter((tab) => tab.key !== 'plans')
  const [active, setActive] = useState(tabs[0].key)

  const empty = (text) => <p>{text}</p>
  const content = {
    plans: () => (plans?.length ? plans.map((plan) => <PlanCard key={plan.id} plan={plan} />) : empty('Chưa có kế hoạch nào được tạo')),
    foods: () => (foods.length ? foods.map((food) => <FoodCard key={food.id} food={food} />) : empty('Chưa có món ăn nào được tạo')),
    exercises: () => (exercises.length ? exercises.map((exercise) => <ExerciseCard key={exercise.id} exercise={exercise} />) : empty('Chưa có bài tập nào được tạo')),
  }

  return (
    <>
      <div className='nav-profile d-flex flex-row'>
        {tabs.map(({ key, className, icon, label }) => (
          <p key={key} role='button' className={`${className} d-flex flex-row align-items-center`} onClick={() => setActive(key)}
            style={{ color: active === key ? 'black' : '#624761', fontWeight: active === key ? 'bold' : 'normal', borderBottom: active === key ? '1px solid black' : 'none' }}>
            <span className='material-symbols-outlined'>{icon}</span>{label}
          </p>
        ))}
      </div>
      <div className={`${active === 'plans' ? 'plan-user' : 'food-user'} d-flex flex-row flex-wrap`}>
        {loading ? <Loading /> : content[active]()}
      </div>
    </>
  )
}
export default ProfileTabs
