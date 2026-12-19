import { useCatalogFacets } from '../../api/queries'
import { EXERCISE_PLACEHOLDER } from '../../Components/Utils/images'
import { ChoiceCards, Field, Input, Textarea } from '../../ui'
import { DIFFICULTIES, suggestionsFrom } from './editorConfig'
import { ImagePicker } from './ImagePicker'
import { TagPicker } from './TagPicker'

const DIFFICULTY_HINT = {
  'Dễ': 'Người mới tập làm được',
  'Trung bình': 'Cần nền tảng cơ bản',
  'Khó': 'Cho người tập lâu',
}

/** Step 1 and 2 of the exercise form; step 3 (the movement steps) is shared with foods. */
export const ExerciseFields = ({ step, form, set, config, onBusy }) => {
  const facets = useCatalogFacets('exercise', {})
  const types = suggestionsFrom(facets.data?.types, config.typeSuggestions)

  if (step === 0) {
    return (
      <div className='flex flex-col gap-4'>
        <Field label='Tên bài tập'>
          {(props) => <Input {...props} required maxLength={150} autoFocus placeholder='Ví dụ: Plank nghiêng'
            value={form.nameExer} onChange={(e) => set({ nameExer: e.target.value })} />}
        </Field>
        <Field label='Nhóm bài tập' hint='Chọn gợi ý hoặc gõ nhóm mới'>
          {(props) => <Input {...props} required maxLength={50} list='exercise-types' value={form.typeExer}
            onChange={(e) => set({ typeExer: e.target.value })} />}
        </Field>
        <datalist id='exercise-types'>{types.map((value) => <option key={value} value={value} />)}</datalist>
        <ChoiceCards name='difficulty' label='Độ khó' columns={3} value={form.difficulty}
          options={DIFFICULTIES.map((value) => ({ value, label: value, description: DIFFICULTY_HINT[value] }))}
          onChange={(difficulty) => set({ difficulty })} />
        <ImagePicker label='Ảnh minh hoạ' value={form.imageExer} placeholder={EXERCISE_PLACEHOLDER} onBusy={onBusy}
          onChange={(imageExer) => set({ imageExer })} />
        <Field label='Giới thiệu ngắn' hint='Bài này giúp gì, cần dụng cụ gì?'>
          {(props) => <Textarea {...props} maxLength={5000} value={form.descExer} onChange={(e) => set({ descExer: e.target.value })} />}
        </Field>
      </div>
    )
  }

  return (
    <div className='flex flex-col gap-4'>
      <div className='grid grid-cols-2 gap-4 sm:grid-cols-3'>
        <Field label='Thời gian (phút)'>
          {(props) => <Input {...props} type='number' inputMode='numeric' required min={1} max={600} value={form.time}
            onChange={(e) => set({ time: e.target.value })} />}
        </Field>
        <Field label='Calo tiêu thụ (kcal)'>
          {(props) => <Input {...props} type='number' inputMode='numeric' required min={0} max={10000} value={form.calo}
            onChange={(e) => set({ calo: e.target.value })} />}
        </Field>
        <Field label='Số lần mỗi hiệp' hint='Bỏ trống nếu tập theo thời gian' className='col-span-2 sm:col-span-1'>
          {(props) => <Input {...props} type='number' inputMode='numeric' min={1} max={1000} value={form.ration}
            onChange={(e) => set({ ration: e.target.value })} />}
        </Field>
      </div>
      <TagPicker label='Nhóm cơ tác động' value={form.support} suggestions={config.supportSuggestions}
        placeholder='Chân, mông' onChange={(support) => set({ support })} />
      <Field label='Phù hợp với'>
        {(props) => <Input {...props} maxLength={255} placeholder='Người mới tập' value={form.targetAudience}
          onChange={(e) => set({ targetAudience: e.target.value })} />}
      </Field>
    </div>
  )
}
