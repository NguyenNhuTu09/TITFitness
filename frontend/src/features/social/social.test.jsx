import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { useMockServer } from '../../test/mockServer'
import { renderWithProviders } from '../../test/render'
import ProfilePage from '../profile/ProfilePage'
import PrivacyPage from '../settings/PrivacyPage'

const renderProfile = (id, query = '') =>
  renderWithProviders(<ProfilePage />, { route: `/app/users/${id}${query}`, path: '/app/users/:id' })

describe('follow on a profile', () => {
  useMockServer()

  it('shows counts and bio, and following updates the count at once', async () => {
    const { user } = renderProfile('mock-user-2')
    expect(await screen.findByRole('heading', { name: 'Lê Minh Quân' })).toBeInTheDocument()
    expect(await screen.findByText('Tập tạ 5 buổi/tuần, đang bulk.')).toBeInTheDocument()
    const followers = await screen.findByRole('button', { name: /người theo dõi/ })
    expect(followers).toHaveTextContent(/^3\s*người theo dõi/)

    expect(screen.getByText('Theo dõi bạn')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Theo dõi lại Lê Minh Quân' }))
    expect(followers).toHaveTextContent(/^4\s*người theo dõi/)
    expect(await screen.findByRole('button', { name: /^Đang theo dõi Lê Minh Quân/ })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /^Đang theo dõi Lê Minh Quân/ }))
    await waitFor(() => expect(followers).toHaveTextContent(/^3\s*người theo dõi/))
  })

  it('a private account hides content and following sends a request', async () => {
    const { user } = renderProfile('mock-user-12')
    expect(await screen.findByText('Đây là tài khoản riêng tư')).toBeInTheDocument()
    await user.click(await screen.findByRole('button', { name: 'Theo dõi Trịnh Hoàng Sơn' }))
    expect(await screen.findByRole('button', { name: /^Đã gửi yêu cầu Trịnh Hoàng Sơn/ })).toBeInTheDocument()
  })

  it('opens the followers list from the URL and filters it', async () => {
    const { user } = renderProfile('mock-user-4', '?list=followers')
    const dialog = await screen.findByRole('dialog')
    const list = await within(dialog).findAllByRole('listitem')
    expect(list).toHaveLength(3)
    await user.type(within(dialog).getByRole('searchbox', { name: 'Tìm theo tên' }), 'quân')
    await waitFor(() => expect(within(dialog).getAllByRole('listitem')).toHaveLength(1))
    expect(within(dialog).getByText('Lê Minh Quân')).toBeInTheDocument()

    await user.click(within(dialog).getByRole('tab', { name: /Đang theo dõi/ }))
    expect(screen.getByTestId('location')).toHaveTextContent('list=following')
  })

  it('says when someone hides their lists', async () => {
    renderProfile('mock-user-6')
    expect(await screen.findAllByLabelText('đang ẩn')).toHaveLength(2)
    expect(screen.queryByRole('button', { name: /người theo dõi/ })).not.toBeInTheDocument()
  })
})

describe('privacy settings', () => {
  useMockServer()

  it('saves the switches and default visibility', async () => {
    const { user } = renderWithProviders(<PrivacyPage />)
    const privateSwitch = await screen.findByRole('switch', { name: /Tài khoản riêng tư/ })
    const save = screen.getByRole('button', { name: 'Lưu thay đổi' })
    expect(save).toBeDisabled()
    await user.click(privateSwitch)
    const food = screen.getByRole('group', { name: 'Món ăn mới' })
    await user.click(within(food).getByRole('radio', { name: 'Người theo dõi' }))
    await user.click(save)
    expect(await screen.findByText('Đã lưu cài đặt quyền riêng tư')).toBeInTheDocument()
    expect(screen.getByRole('switch', { name: /Tài khoản riêng tư/ })).toBeChecked()
    expect(within(screen.getByRole('group', { name: 'Món ăn mới' })).getByRole('radio', { name: 'Người theo dõi' })).toBeChecked()
    expect(screen.getByRole('button', { name: 'Lưu thay đổi' })).toBeDisabled()
  })
})
