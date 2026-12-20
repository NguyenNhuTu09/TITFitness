import { act, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { socialApi } from '../../api/endpoints'
import { tokenStorage } from '../../api/tokenStorage'
import { addNotification, ensureUser } from '../../mocks/db'
import { RealtimeProvider } from '../../realtime/RealtimeProvider'
import { useMockServer } from '../../test/mockServer'
import { renderWithProviders } from '../../test/render'
import ProfilePage from '../profile/ProfilePage'
import PrivacyPage from '../settings/PrivacyPage'
import { NotificationBell } from './NotificationBell'
import NotificationsPage from './NotificationsPage'

const base64 = (value) => btoa(JSON.stringify(value)).replace(/=+$/, '')
const fakeToken = (sub) => `${base64({ alg: 'none' })}.${base64({ sub, exp: Math.floor(Date.now() / 1000) + 3600 })}.x`

describe('notifications page', () => {
  useMockServer()

  it('lists notifications, marks them all read and opens one', async () => {
    const { user } = renderWithProviders(<NotificationsPage />, { route: '/app/notifications', path: '/app/notifications' })
    const list = await screen.findByRole('list', { name: 'Thông báo' })
    expect(within(list).getByText(/đã thích món ăn/)).toBeInTheDocument()
    expect(within(list).getAllByLabelText('chưa đọc').length).toBeGreaterThan(0)

    await user.click(screen.getByRole('button', { name: /Đánh dấu tất cả đã đọc/ }))
    await waitFor(() => expect(within(list).queryAllByLabelText('chưa đọc')).toHaveLength(0))

    await user.click(within(list).getByText(/đã dùng kế hoạch/))
    expect(screen.getByTestId('location')).toHaveTextContent(/^\/app\/plans\/mock-plan-/)
  })

  it('accepts and declines follow requests', async () => {
    await socialApi.updatePrivacy({ ...(await socialApi.privacy()), privateAccount: true })
    const { user } = renderWithProviders(<NotificationsPage />, { route: '/app/notifications?tab=requests', path: '/app/notifications' })
    const requests = await screen.findByRole('list', { name: 'Yêu cầu theo dõi' })
    expect(within(requests).getAllByRole('listitem')).toHaveLength(2)

    await user.click(within(requests).getAllByRole('button', { name: /^Chấp nhận/ })[0])
    expect(await screen.findByText(/đã theo dõi bạn$/)).toBeInTheDocument()
    await user.click(await screen.findByRole('button', { name: /^Từ chối/ }))
    expect(await screen.findByText('Không có yêu cầu nào')).toBeInTheDocument()
  })
})

describe('realtime notifications', () => {
  useMockServer()
  afterEach(() => tokenStorage.clear())

  it('the bell counts a notification pushed over the WebSocket', async () => {
    tokenStorage.save({ accessToken: fakeToken('u1'), refreshToken: 'r' })
    ensureUser('u1')
    renderWithProviders(<RealtimeProvider enabled><NotificationBell /></RealtimeProvider>)
    const bell = await screen.findByRole('link', { name: /^Thông báo, \d+ chưa đọc$/ })
    const before = Number(bell.getAttribute('aria-label').match(/\d+/)[0])

    // Wait for the STOMP subscription, then a mock person likes something.
    await new Promise((resolve) => { setTimeout(resolve, 300) })
    act(() => {
      addNotification('u1', { type: 'FOLLOW', actorId: 'mock-user-8' })
    })
    await waitFor(() => expect(bell).toHaveAccessibleName(`Thông báo, ${before + 1} chưa đọc`))
    expect(await screen.findByText(/đã bắt đầu theo dõi bạn/)).toBeInTheDocument() // the toast
  })
})

describe('block', () => {
  useMockServer()

  it('blocks from the profile, then unblocks from the privacy page', async () => {
    const { user, unmount } = renderWithProviders(<ProfilePage />, { route: '/app/users/mock-user-2?tab=plans', path: '/app/users/:id' })
    await user.click(await screen.findByRole('button', { name: 'Tuỳ chọn cho Lê Minh Quân' }))
    await user.click(screen.getByRole('menuitem', { name: 'Chặn' }))
    const dialog = await screen.findByRole('dialog', { name: 'Chặn Lê Minh Quân?' })
    await user.click(within(dialog).getByRole('button', { name: 'Chặn' }))

    expect(await screen.findByText('Bạn đã chặn Lê Minh Quân')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Bỏ chặn' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Theo dõi/ })).not.toBeInTheDocument()
    unmount()

    renderWithProviders(<PrivacyPage />)
    const blocked = await screen.findByRole('list', { name: 'Tài khoản đã chặn' })
    await user.click(within(blocked).getByRole('button', { name: 'Bỏ chặn Lê Minh Quân' }))
    expect(await screen.findByText('Bạn chưa chặn ai.')).toBeInTheDocument()
  })
})
