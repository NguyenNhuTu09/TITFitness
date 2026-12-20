import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { useMockServer } from '../../test/mockServer'
import { renderWithProviders } from '../../test/render'
import FeedPage from './FeedPage'

describe('feed', () => {
  useMockServer()

  it('starts empty, and following a suggestion fills it', async () => {
    const { user } = renderWithProviders(<FeedPage />, { route: '/app/feed' })
    expect(await screen.findByText('Bảng tin còn trống')).toBeInTheDocument()
    const suggestions = await screen.findByRole('list', { name: 'Gợi ý theo dõi' })
    const [first] = within(suggestions).getAllByRole('button', { name: /^Theo dõi/ })
    await user.click(first)
    const feed = await screen.findByRole('list', { name: 'Bảng tin' })
    expect(within(feed).getAllByRole('article').length).toBeGreaterThan(0)
  })

  it('filters by type and opens Khám phá', async () => {
    const { user } = renderWithProviders(<FeedPage />, { route: '/app/feed?type=PLAN' })
    expect(await screen.findByText('Chưa có bài đăng loại này')).toBeInTheDocument()
    await user.click(screen.getByRole('tab', { name: 'Khám phá' }))
    expect(screen.getByTestId('location')).toHaveTextContent('tab=explore')
    expect((await screen.findAllByRole('link', { name: /Giảm mỡ 4 tuần|Tăng cơ cho người mới/ })).length).toBeGreaterThan(0)
  })
})
