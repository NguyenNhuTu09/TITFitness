import { Armchair, Bike, Dumbbell, Footprints, Scale, TrendingDown, TrendingUp, Zap } from 'lucide-react'

/** Choices for the body profile, shared by the onboarding and the profile page. Values match the API enums. */
export const GENDERS = [
  { value: 'Nam', label: 'Nam' },
  { value: 'Nữ', label: 'Nữ' },
  { value: 'Khác', label: 'Khác' },
]

export const ACTIVITY = [
  { value: 'SEDENTARY', label: 'Ít vận động', description: 'Ngồi nhiều, hầu như không tập', icon: Armchair },
  { value: 'LIGHT', label: 'Nhẹ', description: 'Tập nhẹ 1–3 buổi mỗi tuần', icon: Footprints },
  { value: 'MODERATE', label: 'Vừa', description: 'Tập 3–5 buổi mỗi tuần', icon: Bike },
  { value: 'ACTIVE', label: 'Nhiều', description: 'Tập nặng 6–7 buổi mỗi tuần', icon: Dumbbell },
  { value: 'VERY_ACTIVE', label: 'Rất nhiều', description: 'Tập rất nặng hoặc làm việc chân tay', icon: Zap },
]

export const GOALS = [
  { value: 'LOSE_WEIGHT', label: 'Giảm cân', description: 'Ăn ít hơn nhu cầu khoảng 500 kcal mỗi ngày, giảm chừng 0,5 kg mỗi tuần', icon: TrendingDown },
  { value: 'MAINTAIN', label: 'Giữ cân', description: 'Ăn đúng nhu cầu để giữ cân nặng hiện tại', icon: Scale },
  { value: 'GAIN_MUSCLE', label: 'Tăng cơ', description: 'Ăn dư khoảng 300 kcal mỗi ngày, kết hợp tập sức mạnh', icon: TrendingUp },
]


/** value → label, e.g. ACTIVITY_LABEL.MODERATE === 'Vừa' */
const labels = (options) => Object.fromEntries(options.map((option) => [option.value, option.label]))
export const ACTIVITY_LABEL = labels(ACTIVITY)
export const GOAL_LABEL = labels(GOALS)
