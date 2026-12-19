/**
 * How the create / edit form maps to each catalog's API fields. The form keeps every value as a string (what inputs
 * give back); `toBody` turns it into the request the backend validates (FoodRequest / ExerciseRequest).
 */

const text = (value) => (value ?? '').toString()
const trimmed = (value) => {
  const result = text(value).trim()
  return result === '' ? null : result
}
const number = (value) => (text(value).trim() === '' ? null : Number(value))

/** Steps live in the form as { key, text, image } so React keeps each row's state when rows move. */
let nextKey = 0
export const newStep = (stepText = '', image = '') => ({ key: `step-${nextKey++}`, text: stepText, image })

const stepsToBody = (steps, textField, imageField) =>
  steps
    .filter((step) => step.text.trim())
    .map((step) => ({ [textField]: step.text.trim(), [imageField]: trimmed(step.image) }))

/** Splits "Chân, mông" into tags and joins them back, so chips and free text edit the same value. */
export const splitTags = (value) => text(value).split(',').map((tag) => tag.trim()).filter(Boolean)
export const toggleTag = (value, tag) => {
  const tags = splitTags(value)
  const has = tags.some((t) => t.toLowerCase() === tag.toLowerCase())
  return (has ? tags.filter((t) => t.toLowerCase() !== tag.toLowerCase()) : [...tags, tag]).join(', ')
}

/** Values already in the library first, then the usual ones, without repeats. */
export const suggestionsFrom = (facet, defaults) =>
  [...new Set([...(facet?.map(({ value }) => value) ?? []), ...defaults])]

export const DIFFICULTIES = ['Dễ', 'Trung bình', 'Khó']

export const editorConfig = {
  food: {
    steps: ['Thông tin', 'Nguyên liệu', 'Cách làm'],
    titles: {
      create: 'Thêm món ăn mới',
      edit: 'Sửa món ăn',
    },
    intros: [
      'Tên, loại món và một tấm ảnh hấp dẫn là đủ để bắt đầu.',
      'Calo là tổng cho cả khẩu phần; app tự chia ra mỗi người.',
      'Mỗi bước một việc. Có thể thêm ảnh cho từng bước.',
    ],
    typeSuggestions: ['Món chính', 'Thức ăn liền', 'Salad', 'Đồ uống'],
    supportSuggestions: ['Protein', 'Chất đạm', 'Chất xơ', 'Tiêu hóa'],
    stepLabel: 'Bước nấu',
    stepPlaceholder: 'Ví dụ: Ướp ức gà với muối, tiêu trong 15 phút.',
    empty: () => ({
      nameFood: '', typeFood: '', country: 'Việt Nam', imageFood: '', descFood: '',
      ration: '1', calo: '', support: '', mainMaterial: '', auxiliaryMaterials: '', additives: '', cookingMethod: '',
      steps: [newStep()],
    }),
    fromItem: (food) => ({
      nameFood: text(food.nameFood), typeFood: text(food.typeFood), country: text(food.country),
      imageFood: text(food.imageFood), descFood: text(food.descFood),
      ration: text(food.ration ?? 1), calo: text(food.calo), support: text(food.support),
      mainMaterial: text(food.mainMaterial), auxiliaryMaterials: text(food.auxiliaryMaterials),
      additives: text(food.additives), cookingMethod: text(food.cookingMethod),
      steps: (food.preparationMethods?.length ? food.preparationMethods : [{}])
        .map((step) => newStep(text(step.descCook), text(step.imageCook))),
    }),
    toBody: (form) => ({
      nameFood: form.nameFood.trim(),
      typeFood: form.typeFood.trim(),
      imageFood: trimmed(form.imageFood),
      support: trimmed(form.support),
      ration: number(form.ration),
      calo: number(form.calo),
      mainMaterial: form.mainMaterial.trim(),
      auxiliaryMaterials: trimmed(form.auxiliaryMaterials),
      additives: trimmed(form.additives),
      cookingMethod: trimmed(form.cookingMethod),
      descFood: trimmed(form.descFood),
      country: trimmed(form.country),
      preparationMethods: stepsToBody(form.steps, 'descCook', 'imageCook'),
    }),
  },
  exercise: {
    steps: ['Thông tin', 'Chỉ số', 'Cách tập'],
    titles: {
      create: 'Thêm bài tập mới',
      edit: 'Sửa bài tập',
    },
    intros: [
      'Tên, nhóm bài tập và độ khó giúp người khác tìm thấy bài của bạn.',
      'Một hiệp tập: bao lâu, đốt bao nhiêu calo và tác động nhóm cơ nào.',
      'Mô tả tư thế bắt đầu rồi từng chuyển động. Có thể thêm ảnh cho từng bước.',
    ],
    typeSuggestions: ['Sức mạnh', 'Cardio', 'Giãn cơ', 'Core'],
    supportSuggestions: ['Chân', 'Mông', 'Bụng', 'Lưng', 'Ngực', 'Vai', 'Tay trước', 'Tay sau', 'Toàn thân'],
    stepLabel: 'Bước tập',
    stepPlaceholder: 'Ví dụ: Đứng thẳng, hai chân rộng bằng vai.',
    empty: () => ({
      nameExer: '', typeExer: '', difficulty: 'Dễ', imageExer: '', descExer: '',
      time: '', calo: '', ration: '', support: '', targetAudience: '',
      steps: [newStep()],
    }),
    fromItem: (exercise) => ({
      nameExer: text(exercise.nameExer), typeExer: text(exercise.typeExer), difficulty: text(exercise.difficulty),
      imageExer: text(exercise.imageExer), descExer: text(exercise.descExer),
      time: text(exercise.time), calo: text(exercise.calo), ration: text(exercise.ration),
      support: text(exercise.support), targetAudience: text(exercise.targetAudience),
      steps: (exercise.processing?.length ? exercise.processing : [{}])
        .map((step) => newStep(text(step.descProcess), text(step.imageProcess))),
    }),
    toBody: (form) => ({
      nameExer: form.nameExer.trim(),
      typeExer: form.typeExer.trim(),
      imageExer: trimmed(form.imageExer),
      support: trimmed(form.support),
      ration: number(form.ration),
      calo: number(form.calo),
      time: number(form.time),
      difficulty: trimmed(form.difficulty),
      targetAudience: trimmed(form.targetAudience),
      descExer: trimmed(form.descExer),
      processing: stepsToBody(form.steps, 'descProcess', 'imageProcess'),
    }),
  },
}
