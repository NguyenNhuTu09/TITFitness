import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { useMockServer } from '../../test/mockServer'
import { renderWithProviders } from '../../test/render'
import PlanBoardPage from '../plans/PlanBoardPage'
import ProfilePage from '../profile/ProfilePage'

describe('plans of other people', () => {
  useMockServer()

  it('the profile lists the plans I may see', async () => {
    const { user } = renderWithProviders(<ProfilePage />, { route: '/app/users/mock-user-2?tab=plans', path: '/app/users/:id' })
    expect(await screen.findByRole('link', { name: 'Tăng cơ cho người mới' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Thực đơn eat clean 1 tuần' })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Theo dõi lại Lê Minh Quân' }))
    await user.click(screen.getByRole('tab', { name: /Món ăn/ }))
    await user.click(screen.getByRole('tab', { name: /Kế hoạch/ }))
    expect(await screen.findByRole('link', { name: 'Thực đơn eat clean 1 tuần' })).toBeInTheDocument()
  })

  it('opens someone else\'s plan read only and copies it', async () => {
    const { user } = renderWithProviders(<PlanBoardPage />, { route: '/app/plans/mock-plan-1', path: '/app/plans/:id' })
    expect(await screen.findByRole('heading', { name: 'Giảm mỡ 4 tuần' })).toBeInTheDocument()
    expect(screen.getByText('Chỉ xem')).toBeInTheDocument()
    expect(await screen.findAllByText('Ức gà áp chảo')).not.toHaveLength(0)
    expect(screen.queryByRole('button', { name: /Đánh dấu đã xong/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^Thêm$/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Kéo .* sang ngày khác/ })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Dùng kế hoạch này' }))
    const dialog = await screen.findByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: 'Thêm vào kế hoạch của tôi' }))
    expect(await screen.findByText(/Đã thêm "Giảm mỡ 4 tuần" vào kế hoạch của bạn/)).toBeInTheDocument()
    expect(screen.getByTestId('location')).toHaveTextContent(/^\/app\/plans\/mock-plan-\d+$/)
  })
})
