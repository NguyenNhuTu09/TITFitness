import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it } from 'vitest'
import { newStep } from './editorConfig'
import { StepsEditor } from './StepsEditor'

const Harness = ({ initial }) => {
  const [steps, setSteps] = useState(initial)
  return <StepsEditor steps={steps} onChange={setSteps} label='Bước nấu' placeholder='' />
}

const texts = () => screen.getAllByRole('textbox').map((box) => box.value)

describe('StepsEditor', () => {
  it('adds, reorders and removes steps', async () => {
    const user = userEvent.setup()
    render(<Harness initial={[newStep('Luộc gà'), newStep('Rửa rau')]} />)

    await user.click(screen.getByRole('button', { name: 'Thêm bước' }))
    await user.type(screen.getByRole('textbox', { name: 'Bước nấu 3' }), 'Trộn')
    expect(texts()).toEqual(['Luộc gà', 'Rửa rau', 'Trộn'])

    await user.click(screen.getByRole('button', { name: 'Chuyển bước nấu 2 lên' }))
    expect(texts()).toEqual(['Rửa rau', 'Luộc gà', 'Trộn'])

    await user.click(screen.getByRole('button', { name: 'Xoá bước nấu 2' }))
    expect(texts()).toEqual(['Rửa rau', 'Trộn'])
  })

  it('cannot move the first step up or the last step down', () => {
    render(<Harness initial={[newStep('A'), newStep('B')]} />)
    expect(screen.getByRole('button', { name: 'Chuyển bước nấu 1 lên' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Chuyển bước nấu 2 xuống' })).toBeDisabled()
  })

  it('keeps one empty step when the last one is removed', async () => {
    const user = userEvent.setup()
    render(<Harness initial={[newStep('Chỉ một bước')]} />)
    await user.click(screen.getByRole('button', { name: 'Xoá bước nấu 1' }))
    expect(texts()).toEqual([''])
  })
})
