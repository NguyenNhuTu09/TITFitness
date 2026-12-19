import { screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { renderWithProviders } from '../../test/render'
import LoginPage from './LoginPage'

const renderLogin = (login) =>
  renderWithProviders(<LoginPage />, { route: '/login', path: '/login', auth: { user: null, login } })

describe('LoginPage', () => {
  it('signs in and goes to the dashboard', async () => {
    const login = vi.fn().mockResolvedValue({})
    const { user } = renderLogin(login)
    await user.type(screen.getByLabelText('Email'), 'minhanh@titfitness.example')
    await user.type(screen.getByLabelText('Mật khẩu'), 'Demo@12345')
    await user.click(screen.getByRole('button', { name: 'Đăng nhập' }))
    expect(login).toHaveBeenCalledWith({ email: 'minhanh@titfitness.example', password: 'Demo@12345' })
    await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent('/app/home'))
  })

  it('shows a Vietnamese message for wrong credentials', async () => {
    const login = vi.fn().mockRejectedValue({ response: { status: 401, data: { detail: 'Invalid email or password' } } })
    const { user } = renderLogin(login)
    await user.type(screen.getByLabelText('Email'), 'minhanh@titfitness.example')
    await user.type(screen.getByLabelText('Mật khẩu'), 'sai-mat-khau')
    await user.click(screen.getByRole('button', { name: 'Đăng nhập' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Email hoặc mật khẩu không đúng')
    expect(screen.getByRole('button', { name: 'Đăng nhập' })).toBeEnabled()
  })
})
