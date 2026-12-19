import { useCatalogFacets } from '../../api/queries'
import { FOOD_PLACEHOLDER } from '../../Components/Utils/images'
import { formatNumber } from '../../lib/format'
import { Field, Input, Textarea } from '../../ui'
import { suggestionsFrom } from './editorConfig'
import { ImagePicker } from './ImagePicker'
import { TagPicker } from './TagPicker'

/** Step 1 and 2 of the food form; step 3 (the cooking steps) is shared with exercises. */
export const FoodFields = ({ step, form, set, config, onBusy }) => {
  const facets = useCatalogFacets('food', {})
  const types = suggestionsFrom(facets.data?.types, config.typeSuggestions)
  const countries = suggestionsFrom(facets.data?.countries, ['Việt Nam'])
  const ration = Number(form.ration) || 1
  const perServing = form.calo !== '' ? Math.round(Number(form.calo) / ration) : null

  if (step === 0) {
    return (
      <div className='flex flex-col gap-4'>
        <Field label='Tên món'>
          {(props) => <Input {...props} required maxLength={150} autoFocus placeholder='Ví dụ: Salad ức gà sốt mè'
            value={form.nameFood} onChange={(e) => set({ nameFood: e.target.value })} />}
        </Field>
        <div className='grid gap-4 sm:grid-cols-2'>
          <Field label='Loại món' hint='Chọn gợi ý hoặc gõ loại mới'>
            {(props) => <Input {...props} required maxLength={50} list='food-types' value={form.typeFood}
              onChange={(e) => set({ typeFood: e.target.value })} />}
          </Field>
          <Field label='Quốc gia'>
            {(props) => <Input {...props} maxLength={100} list='food-countries' value={form.country}
              onChange={(e) => set({ country: e.target.value })} />}
          </Field>
        </div>
        <datalist id='food-types'>{types.map((value) => <option key={value} value={value} />)}</datalist>
        <datalist id='food-countries'>{countries.map((value) => <option key={value} value={value} />)}</datalist>
        <ImagePicker label='Ảnh món ăn' value={form.imageFood} placeholder={FOOD_PLACEHOLDER} onBusy={onBusy}
          onChange={(imageFood) => set({ imageFood })} />
        <Field label='Giới thiệu ngắn' hint='Món này có gì ngon, hợp với ai?'>
          {(props) => <Textarea {...props} maxLength={5000} value={form.descFood} onChange={(e) => set({ descFood: e.target.value })} />}
        </Field>
      </div>
    )
  }

  return (
    <div className='flex flex-col gap-4'>
      <div className='grid grid-cols-2 gap-4'>
        <Field label='Khẩu phần (người)'>
          {(props) => <Input {...props} type='number' inputMode='numeric' required min={1} max={100} value={form.ration}
            onChange={(e) => set({ ration: e.target.value })} />}
        </Field>
        <Field label='Tổng calo (kcal)'
          hint={perServing != null && ration > 1 ? `≈ ${formatNumber(perServing)} kcal mỗi người` : 'Cho cả khẩu phần'}>
          {(props) => <Input {...props} type='number' inputMode='numeric' required min={0} max={10000} value={form.calo}
            onChange={(e) => set({ calo: e.target.value })} />}
        </Field>
      </div>
      <Field label='Nguyên liệu chính' hint='Ngăn cách bằng dấu phẩy'>
        {(props) => <Input {...props} required maxLength={1000} placeholder='Ức gà, xà lách' value={form.mainMaterial}
          onChange={(e) => set({ mainMaterial: e.target.value })} />}
      </Field>
      <div className='grid gap-4 sm:grid-cols-2'>
        <Field label='Nguyên liệu phụ'>
          {(props) => <Input {...props} maxLength={1000} placeholder='Cà chua, dưa leo' value={form.auxiliaryMaterials}
            onChange={(e) => set({ auxiliaryMaterials: e.target.value })} />}
        </Field>
        <Field label='Gia vị'>
          {(props) => <Input {...props} maxLength={1000} placeholder='Muối, tiêu, dầu mè' value={form.additives}
            onChange={(e) => set({ additives: e.target.value })} />}
        </Field>
      </div>
      <Field label='Cách chế biến'>
        {(props) => <Input {...props} maxLength={100} placeholder='Luộc, trộn' value={form.cookingMethod}
          onChange={(e) => set({ cookingMethod: e.target.value })} />}
      </Field>
      <TagPicker label='Dinh dưỡng nổi bật' value={form.support} suggestions={config.supportSuggestions}
        onChange={(support) => set({ support })} />
    </div>
  )
}
