import { Clock, Dumbbell, Flame, UtensilsCrossed, Users } from 'lucide-react'
import { EXERCISE_PLACEHOLDER, FOOD_PLACEHOLDER } from '../../Components/Utils/images'

/** Status tone of each difficulty, so a badge shows colour and label together. */
export const DIFFICULTY_TONE = { 'Dễ': 'success', 'Trung bình': 'warning', 'Khó': 'danger' }

/**
 * Everything the library page needs to know about one catalog: field names, chip groups and labels.
 * Calorie range keys and bounds match the backend's facets (FoodService / ExerciseService.CALORIE_RANGES).
 */
export const catalogConfig = {
  food: {
    kind: 'food',
    path: '/app/menu',
    title: 'Món ăn',
    noun: 'món ăn',
    icon: UtensilsCrossed,
    placeholder: FOOD_PLACEHOLDER,
    searchHint: 'Tìm món, nguyên liệu… ví dụ: phở, ức gà',
    name: (item) => item.nameFood,
    image: (item) => item.imageFood,
    type: (item) => item.typeFood,
    description: (item) => item.descFood,
    // The headline number on a card: calories per person.
    energy: (item) => Math.round(item.calo / (item.ration || 1)),
    energyNote: 'mỗi người',
    facts: (item) => [
      { icon: Flame, label: `${item.calo} kcal` },
      { icon: Users, label: `${item.ration ?? 1} người` },
    ],
    // Chip groups: `param` is the list filter, `facet` the facets field with the counts.
    groups: [{ param: 'type', facet: 'types', label: 'Loại món' }],
    selects: [{ param: 'country', facet: 'countries', label: 'Quốc gia', all: 'Mọi quốc gia' }],
    calories: [
      { key: 'UNDER_300', label: 'Dưới 300 kcal', maxCalo: 299 },
      { key: 'FROM_300_TO_500', label: '300–500 kcal', minCalo: 300, maxCalo: 500 },
      { key: 'OVER_500', label: 'Trên 500 kcal', minCalo: 501 },
    ],
  },
  exercise: {
    kind: 'exercise',
    path: '/app/exercises',
    title: 'Bài tập',
    noun: 'bài tập',
    icon: Dumbbell,
    placeholder: EXERCISE_PLACEHOLDER,
    searchHint: 'Tìm bài tập, ví dụ: squat, plank',
    name: (item) => item.nameExer,
    image: (item) => item.imageExer,
    type: (item) => item.typeExer,
    description: (item) => item.descExer,
    energy: (item) => item.calo,
    facts: (item) => [
      { icon: Flame, label: `${item.calo} kcal` },
      { icon: Clock, label: `${item.time} phút` },
    ],
    groups: [
      { param: 'difficulty', facet: 'difficulties', label: 'Độ khó' },
      { param: 'type', facet: 'types', label: 'Nhóm' },
    ],
    selects: [],
    calories: [
      { key: 'UNDER_50', label: 'Dưới 50 kcal', maxCalo: 49 },
      { key: 'FROM_50_TO_100', label: '50–100 kcal', minCalo: 50, maxCalo: 100 },
      { key: 'OVER_100', label: 'Trên 100 kcal', minCalo: 101 },
    ],
  },
}

export const SORTS = [
  ['NEWEST', 'Mới nhất'],
  ['POPULAR', 'Nhiều lượt thích'],
  ['CALORIES_ASC', 'Calo thấp trước'],
  ['CALORIES_DESC', 'Calo cao trước'],
  ['NAME', 'Tên A–Z'],
]

export const MEAL_TYPES = [
  ['BREAKFAST', 'Bữa sáng'],
  ['LUNCH', 'Bữa trưa'],
  ['DINNER', 'Bữa tối'],
  ['SNACK', 'Bữa phụ'],
]
