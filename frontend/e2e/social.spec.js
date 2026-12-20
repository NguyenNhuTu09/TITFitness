import { expect, test, unique } from './fixtures'

const BAO = { email: 'quocbao@titfitness.example', password: 'Demo@12345', name: 'Trần Quốc Bảo' }

/** Signs in as Trần Quốc Bảo in a separate browser session; returns that page and his user id. */
const signInAsBao = async (browser) => {
  const context = await browser.newContext({ storageState: { cookies: [], origins: [] }, locale: 'vi-VN', timezoneId: 'Asia/Ho_Chi_Minh' })
  const page = await context.newPage()
  await page.goto('/login')
  await page.getByLabel('Email').fill(BAO.email)
  await page.getByLabel('Mật khẩu', { exact: true }).fill(BAO.password)
  await page.getByRole('button', { name: 'Đăng nhập' }).click()
  await expect(page).toHaveURL(/\/app\//)
  const id = await page.evaluate(() =>
    JSON.parse(atob(localStorage.getItem('titfitness.accessToken').split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).sub)
  return { page, id, close: () => context.close() }
}

const followButton = (page, name) => page.getByRole('button', { name: new RegExp(`^Theo dõi( lại)? ${name}$`) })
const followingButton = (page, name) => page.getByRole('button', { name: new RegExp(`^Đang theo dõi ${name}`) })
const followerCount = async (page) =>
  Number((await page.getByRole('button', { name: /người theo dõi/ }).textContent()).match(/\d+/)[0])

/** On a profile: follows the person if the demo user doesn't yet (the demo data may already have it). */
const ensureFollowing = async (page, name) => {
  await expect(followButton(page, name).or(followingButton(page, name))).toBeVisible()
  if (await followButton(page, name).isVisible()) await followButton(page, name).click()
  await expect(followingButton(page, name)).toBeVisible()
}

test('follow → a shared plan shows in the feed → open it read only → "Dùng kế hoạch này" copies it', async ({ page, browser }) => {
  // Bảo shares a new public plan.
  const planName = unique('Kế hoạch chia sẻ')
  const bao = await signInAsBao(browser)
  await bao.page.goto('/app/plans?new=1')
  const form = bao.page.getByRole('dialog')
  await form.getByLabel('Tên kế hoạch').fill(planName)
  await form.getByRole('button', { name: '1 tuần' }).click()
  await form.getByText('Công khai', { exact: true }).click()
  await form.getByRole('button', { name: 'Tạo kế hoạch' }).click()
  await expect(bao.page.getByRole('heading', { name: planName })).toBeVisible()
  await bao.close()

  // The demo user follows Bảo; the plan is on his profile and at the top of the feed.
  await page.goto(`/app/users/${bao.id}?tab=plans`)
  await ensureFollowing(page, BAO.name)
  await expect(page.getByRole('link', { name: planName })).toBeVisible()

  await page.goto('/app/feed')
  await page.getByRole('link', { name: planName }).first().click()
  await expect(page.getByRole('heading', { name: planName })).toBeVisible()
  await expect(page.getByText('Chỉ xem')).toBeVisible()
  await expect(page.getByRole('button', { name: /^Đánh dấu đã xong/ })).toHaveCount(0)

  await page.getByRole('button', { name: 'Dùng kế hoạch này' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Thêm vào kế hoạch của tôi' }).click()
  // Now the demo user's own plan, linked to the original.
  await expect(page.getByText(/Dựa trên/)).toBeVisible()
  await expect(page.getByText('Chỉ xem')).toHaveCount(0)
})

test('unfollow and follow again: the count changes at once and is saved', async ({ page, browser }) => {
  const bao = await signInAsBao(browser)
  await bao.close()
  await page.goto(`/app/users/${bao.id}`)
  await ensureFollowing(page, BAO.name)
  const following = await followerCount(page)

  await followingButton(page, BAO.name).click()
  await expect(followButton(page, BAO.name)).toBeVisible()
  await expect(page.getByRole('button', { name: /người theo dõi/ })).toHaveText(new RegExp(`^${following - 1}\\s*người theo dõi`))
  await page.reload()
  await expect(followButton(page, BAO.name)).toBeVisible()

  await followButton(page, BAO.name).click()
  await expect(page.getByRole('button', { name: /người theo dõi/ })).toHaveText(new RegExp(`^${following}\\s*người theo dõi`))
  // His followers list has the demo user.
  await page.getByRole('button', { name: /người theo dõi/ }).click()
  await expect(page.getByRole('dialog').getByText('Nguyễn Minh Anh')).toBeVisible()
})

test('privacy settings are saved on the server', async ({ page }) => {
  await page.goto('/app/settings/privacy')
  const body = page.getByRole('switch', { name: 'Hiện chỉ số cơ thể' })
  const was = await body.isChecked()
  // The checkbox itself is visually hidden behind the drawn switch; click its label like a person would.
  const toggle = () => page.getByText('Hiện chỉ số cơ thể', { exact: true }).click()
  await toggle()
  await page.getByRole('button', { name: 'Lưu thay đổi' }).click()
  await expect(page.getByText('Đã lưu cài đặt quyền riêng tư')).toBeVisible()

  await page.reload()
  const after = page.getByRole('switch', { name: 'Hiện chỉ số cơ thể' })
  if (was) await expect(after).not.toBeChecked()
  else await expect(after).toBeChecked()
  // Put it back so the test can run again.
  await toggle()
  await page.getByRole('button', { name: 'Lưu thay đổi' }).click()
  await expect(page.getByText('Đã lưu cài đặt quyền riêng tư')).toBeVisible()
})

test('a notification arrives live: someone uses my plan and the bell counts it without a reload', async ({ page, browser }) => {
  // The demo user shares a public plan.
  const planName = unique('Kế hoạch được dùng')
  await page.goto('/app/plans?new=1')
  const form = page.getByRole('dialog')
  await form.getByLabel('Tên kế hoạch').fill(planName)
  await form.getByRole('button', { name: '1 tuần' }).click()
  await form.getByText('Công khai', { exact: true }).click()
  await form.getByRole('button', { name: 'Tạo kế hoạch' }).click()
  await expect(page.getByRole('heading', { name: planName })).toBeVisible()
  const planUrl = page.url()

  await page.goto('/app/notifications')
  await expect(page.getByText('Trực tiếp')).toBeVisible() // the WebSocket is up
  const bell = page.getByRole('link', { name: /^Thông báo/ }).first()
  const unread = async () => Number(((await bell.getAttribute('aria-label')).match(/\d+/) ?? ['0'])[0])
  const before = await unread()

  // Bảo copies it in his own session.
  const bao = await signInAsBao(browser)
  await bao.page.goto(new URL(planUrl).pathname)
  await bao.page.getByRole('button', { name: 'Dùng kế hoạch này' }).click()
  await bao.page.getByRole('dialog').getByRole('button', { name: 'Thêm vào kế hoạch của tôi' }).click()
  await expect(bao.page.getByText(/Dựa trên/)).toBeVisible()
  await bao.close()

  // Pushed over the socket: the list, the bell and a toast update with no reload.
  await expect(page.getByRole('list', { name: 'Thông báo' }).getByText(`đã dùng kế hoạch “${planName}” của bạn`)).toBeVisible()
  await expect(bell).toHaveAccessibleName(`Thông báo, ${before + 1} chưa đọc`)
})
