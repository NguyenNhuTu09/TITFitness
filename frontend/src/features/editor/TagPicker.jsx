import { Check } from 'lucide-react'
import { Chip, Field, Input } from '../../ui'
import { splitTags, toggleTag } from './editorConfig'

/** A comma-separated text field with suggestion chips that add or remove a tag, e.g. muscle groups "Chân, mông". */
export const TagPicker = ({ label, hint, value, onChange, suggestions, placeholder, maxLength = 255 }) => {
  const tags = splitTags(value).map((tag) => tag.toLowerCase())
  return (
    <div className='flex flex-col gap-2'>
      <Field label={label} hint={hint}>
        {(props) => <Input {...props} value={value} placeholder={placeholder} maxLength={maxLength}
          onChange={(event) => onChange(event.target.value)} />}
      </Field>
      <div className='flex flex-wrap gap-1.5' role='group' aria-label={`Gợi ý ${label.toLowerCase()}`}>
        {suggestions.map((tag) => {
          const on = tags.includes(tag.toLowerCase())
          return (
            <Chip key={tag} selected={on} onClick={() => onChange(toggleTag(value, tag))}>
              {on && <Check className='size-3.5' aria-hidden />}{tag}
            </Chip>
          )
        })}
      </div>
    </div>
  )
}
