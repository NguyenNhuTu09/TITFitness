/**
 * Foods, exercises and plans of the mock people (phase 2), with a visibility each, so profiles, the plan viewer and
 * "Dùng kế hoạch này" can be tried before the backend has them. Kept in the same store as db.js (reset together).
 */

const DAY = 86_400_000
const iso = (date) => date.toISOString().slice(0, 10)
const addDays = (dateIso, n) => iso(new Date(Date.parse(`${dateIso}T00:00:00Z`) + n * DAY))
const TODAY = iso(new Date())

const FOODS = [
  ['Ức gà áp chảo', 'Món mặn', 320], ['Salad cá ngừ', 'Salad', 280], ['Phở bò ít bánh', 'Món nước', 410],
  ['Cháo yến mạch chuối', 'Bữa sáng', 260], ['Cơm gạo lứt cá hồi', 'Món mặn', 520], ['Sinh tố bơ', 'Đồ uống', 230],
  ['Bún gà nấm', 'Món nước', 390], ['Trứng luộc rau củ', 'Bữa sáng', 210], ['Đậu hũ sốt cà', 'Món chay', 250],
  ['Bò xào bông cải', 'Món mặn', 430], ['Sữa chua hạt chia', 'Ăn vặt', 180], ['Gỏi cuốn tôm', 'Khai vị', 240],
]
const EXERCISES = [
  ['Chạy bộ 30 phút', 'Cardio', 300, 30, 'Dễ'], ['Squat tạ đơn', 'Sức mạnh', 180, 20, 'Trung bình'],
  ['Hít đất', 'Sức mạnh', 90, 10, 'Dễ'], ['Yoga buổi sáng', 'Dẻo dai', 120, 25, 'Dễ'],
  ['HIIT toàn thân', 'Cardio', 350, 20, 'Khó'], ['Deadlift', 'Sức mạnh', 220, 25, 'Khó'],
  ['Plank 3 hiệp', 'Core', 60, 8, 'Trung bình'], ['Đạp xe 45 phút', 'Cardio', 400, 45, 'Trung bình'],
]
const PLAN_NAMES = [
  ['Giảm mỡ 4 tuần', 'Ăn thâm hụt 400 kcal, cardio xen kẽ sức mạnh.'],
  ['Tăng cơ cho người mới', 'Tập toàn thân 3 buổi/tuần, đủ đạm.'],
  ['Thực đơn eat clean 1 tuần', 'Món Việt ít dầu mỡ, dễ nấu.'],
  ['Chuẩn bị chạy 10 km', null],
  ['Yoga và ăn nhẹ', 'Mỗi sáng 25 phút yoga.'],
]
const VISIBILITIES = ['PUBLIC', 'PUBLIC', 'FOLLOWERS', 'PRIVATE']

export const createContent = (users) => {
  const foods = []
  const exercises = []
  const plans = []
  const days = new Map()
  let minutes = 5

  ;[...users.values()].forEach((user, u) => {
    const author = { id: user.id, userName: user.userName, lastFirstName: user.lastFirstName, avatar: null }
    const foodCount = 3 + (u % 4)
    for (let i = 0; i < foodCount; i += 1) {
      const [nameFood, typeFood, calo] = FOODS[(u * 3 + i) % FOODS.length]
      foods.push({
        id: `mock-food-${foods.length + 1}`, author, nameFood, typeFood, imageFood: null, support: null, ration: 1, calo,
        mainMaterial: null, auxiliaryMaterials: null, additives: null, cookingMethod: null,
        descFood: `${nameFood} theo cách của ${user.lastFirstName}.`, country: 'Việt Nam', preparationMethods: [],
        likeCount: 3 + ((u * 7 + i * 5) % 40), saveCount: (u + i) % 9, likedBy: new Set(), savedBy: new Set(),
        visibility: VISIBILITIES[(u + i) % VISIBILITIES.length],
        createdAt: new Date(Date.now() - (minutes += 131) * 60_000).toISOString(),
      })
    }
    const exerciseCount = 2 + (u % 3)
    for (let i = 0; i < exerciseCount; i += 1) {
      const [nameExer, typeExer, calo, time, difficulty] = EXERCISES[(u * 2 + i) % EXERCISES.length]
      exercises.push({
        id: `mock-exercise-${exercises.length + 1}`, author, nameExer, typeExer, imageExer: null, support: null, ration: 1,
        calo, time, difficulty, targetAudience: null, descExer: `${nameExer} do ${user.lastFirstName} chia sẻ.`, processing: [],
        likeCount: 2 + ((u * 5 + i * 3) % 30), saveCount: (u * 2 + i) % 7, likedBy: new Set(), savedBy: new Set(),
        visibility: VISIBILITIES[(u + i + 1) % VISIBILITIES.length],
        createdAt: new Date(Date.now() - (minutes += 157) * 60_000).toISOString(),
      })
    }
  })

  // Plans: every mock person but the 4th has one or two, each a week or two long with real items.
  ;[...users.values()].forEach((user, u) => {
    const count = u % 4 === 3 ? 0 : 1 + (u % 2)
    for (let p = 0; p < count; p += 1) {
      const [planName, descPlan] = PLAN_NAMES[(u + p) % PLAN_NAMES.length]
      const length = (u + p) % 2 ? 14 : 7
      const dayStart = addDays(TODAY, -((u * 3 + p * 5) % 10))
      const plan = {
        id: `mock-plan-${plans.length + 1}`, userId: user.id, planName, descPlan, dayStart, dayEnd: addDays(dayStart, length - 1),
        status: 'IN_PROGRESS', createdAt: new Date(Date.now() - (minutes += 211) * 60_000).toISOString(),
        visibility: p === 0 ? 'PUBLIC' : u % 8 === 1 ? 'FOLLOWERS' : 'PRIVATE',
        copyCount: (u * 7 + p * 3) % 25, copiedFrom: null,
      }
      plans.push(plan)
      days.set(plan.id, Array.from({ length }, (_, d) => {
        const date = addDays(dayStart, d)
        const meal = FOODS[(u + d) % FOODS.length]
        const lunch = FOODS[(u + d + 4) % FOODS.length]
        const workout = EXERCISES[(u + d) % EXERCISES.length]
        const items = [
          { kind: 'MEAL', name: meal[0], mealType: 'BREAKFAST', servings: 1, calories: meal[2], time: '07:00' },
          { kind: 'MEAL', name: lunch[0], mealType: 'LUNCH', servings: 1, calories: lunch[2], time: '12:00' },
          ...(d % 2 === 0 ? [{ kind: 'WORKOUT', name: workout[0], minutes: workout[3], calories: workout[2], time: '18:00' }] : []),
        ].map((item, i) => ({
          id: `${plan.id}-d${d + 1}-i${i + 1}`, refId: `mock-ref-${i}`, imageUrl: null, mealType: null, servings: null, minutes: null,
          sets: null, reps: null, note: null, done: date < TODAY && i !== 1, doneAt: null, skipped: false, ...item,
        }))
        return { id: `${plan.id}-d${d + 1}`, planId: plan.id, dayName: `Ngày thứ ${d + 1}`, date, note: d === 0 ? 'Bắt đầu nhẹ nhàng.' : null, items }
      }))
    }
  })

  return { foods, exercises, plans, days, overrides: new Map(), copies: new Map() }
}

/** Totals of a day, the way DayPlanResponse computes them. */
export const dayResponse = (day, owner) => {
  const items = owner ? day.items : day.items.map((item) => ({ ...item, done: false, skipped: false, doneAt: null }))
  const sum = (kind, onlyDone) => items.filter((i) => i.kind === kind && !i.skipped && (!onlyDone || i.done)).reduce((t, i) => t + (i.calories ?? 0), 0)
  return {
    id: day.id, planId: day.planId, dayName: day.dayName, date: day.date, note: owner ? day.note : null, items,
    extraCaloIn: 0, extraCaloOut: 0,
    caloIn: sum('MEAL', true), caloOut: sum('WORKOUT', true),
    plannedCaloIn: sum('MEAL', false), plannedCaloOut: sum('WORKOUT', false),
    itemCount: items.length, doneCount: items.filter((i) => i.done).length, skippedCount: items.filter((i) => i.skipped).length,
  }
}

export { addDays as addIsoDays }
