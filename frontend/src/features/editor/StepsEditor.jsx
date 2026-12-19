import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react'

import { Button, Textarea } from '../../ui'
import { newStep } from './editorConfig'
import { ImagePicker } from './ImagePicker'

const MAX_STEPS = 50

/**
 * Ordered steps with text and an optional photo each: add, remove and move up or down.
 * Empty steps are dropped when saving, so a trailing blank row is harmless.
 */
export const StepsEditor = ({ steps, onChange, onBusy, label, placeholder }) => {
  const update = (key, change) => onChange(steps.map((step) => (step.key === key ? { ...step, ...change } : step)))
  const remove = (key) => onChange(steps.length > 1 ? steps.filter((step) => step.key !== key) : [newStep()])
  const move = (index, by) => {
    const next = [...steps]
    const [step] = next.splice(index, 1)
    next.splice(index + by, 0, step)
    onChange(next)
  }

  return (
    <div className='flex flex-col gap-3'>
      <ol className='flex list-none flex-col gap-3 pl-0'>
        {steps.map((step, index) => (
          <li key={step.key} className='flex gap-3 rounded-card border border-line bg-surface p-3'>
            <span className='grid size-7 shrink-0 place-items-center rounded-full bg-surface-2 text-sm font-semibold text-muted'>{index + 1}</span>
            <div className='flex min-w-0 flex-1 flex-col gap-2 sm:flex-row'>
              <Textarea aria-label={`${label} ${index + 1}`} placeholder={placeholder} value={step.text} maxLength={2000}
                className='flex-1' onChange={(event) => update(step.key, { text: event.target.value })} />
              <ImagePicker compact value={step.image} label={`${label} ${index + 1}`} onBusy={onBusy}
                onChange={(image) => update(step.key, { image })} />
            </div>
            <div className='flex shrink-0 flex-col gap-1'>
              <Button variant='ghost' size='icon-sm' disabled={index === 0} onClick={() => move(index, -1)}
                aria-label={`Chuyển ${label.toLowerCase()} ${index + 1} lên`}><ArrowUp className='size-4' aria-hidden /></Button>
              <Button variant='ghost' size='icon-sm' disabled={index === steps.length - 1} onClick={() => move(index, 1)}
                aria-label={`Chuyển ${label.toLowerCase()} ${index + 1} xuống`}><ArrowDown className='size-4' aria-hidden /></Button>
              <Button variant='ghost' size='icon-sm' className='text-danger' onClick={() => remove(step.key)}
                aria-label={`Xoá ${label.toLowerCase()} ${index + 1}`}><Trash2 className='size-4' aria-hidden /></Button>
            </div>
          </li>
        ))}
      </ol>
      <Button variant='secondary' className='self-start' disabled={steps.length >= MAX_STEPS} onClick={() => onChange([...steps, newStep()])}>
        <Plus className='size-4' aria-hidden />Thêm bước
      </Button>
    </div>
  )
}
