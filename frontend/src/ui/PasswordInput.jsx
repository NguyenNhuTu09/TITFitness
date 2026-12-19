import { useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { Input } from './Field'

/** A password field with a button to show what was typed. */
export const PasswordInput = (props) => {
  const [visible, setVisible] = useState(false)
  return (
    <Input {...props} type={visible ? 'text' : 'password'}
      end={(
        <button type='button' onClick={() => setVisible((v) => !v)} aria-pressed={visible}
          aria-label={visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
          className='grid size-8 place-items-center rounded-lg text-muted hover:bg-surface-2 hover:text-ink'>
          {visible ? <EyeOff className='size-4' aria-hidden /> : <Eye className='size-4' aria-hidden />}
        </button>
      )} />
  )
}
