import { describe, expect, it } from 'vitest'
import { errorMessage } from './client'

const failure = (status, data) => ({ response: { status, data } })

describe('errorMessage', () => {
  it('lists field errors from a validation problem', () => {
    expect(errorMessage(failure(400, { errors: { nameFood: 'must not be blank', calo: 'must be ≥ 0' } })))
      .toBe('nameFood: must not be blank\ncalo: must be ≥ 0')
  })

  it('says wrong credentials for a 401 instead of the English detail', () => {
    expect(errorMessage(failure(401, { detail: 'Invalid email or password' }))).toBe('Email hoặc mật khẩu không đúng')
  })

  it('uses the problem detail, then a network message, then the fallback', () => {
    expect(errorMessage(failure(409, { detail: 'Email already in use' }))).toBe('Email already in use')
    expect(errorMessage(new Error('Network Error'))).toBe('Không kết nối được tới máy chủ')
    expect(errorMessage(failure(500, {}), 'Thử lại sau')).toBe('Thử lại sau')
  })
})
