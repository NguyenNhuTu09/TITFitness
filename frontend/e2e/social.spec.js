import { expect, test } from './fixtures'

/** Someone other than the demo user who posted a food, read from the library's own API response. */
const findOtherAuthor = async (page) => {
  const response = page.waitForResponse((r) => /\/api\/v1\/foods\?/.test(r.url()) && r.request().method() === 'GET' && r.ok())
  await page.goto('/app/menu')
  const { items } = await (await response).json()
  const author = items.map((food) => food.author).find((a) => a && a.userName !== 'minhanh')
  expect(author, 'a food posted by another demo user').toBeTruthy()
  return author
}

test('follow someone from their profile, the count changes and stays after a reload, then unfollow', async ({ page }) => {
  const author = await findOtherAuthor(page)
  const name = author.lastFirstName ?? author.userName
  await page.goto(`/app/users/${author.id}`)
  await expect(page.getByRole('heading', { name })).toBeVisible()

  const followers = page.getByRole('button', { name: /người theo dõi/ })
  await expect(followers).toHaveText(/\d/)
  const before = Number((await followers.textContent()).match(/\d+/)[0])

  await page.getByRole('button', { name: new RegExp(`^Theo dõi( lại)? ${name}$`) }).click()
  await expect(page.getByRole('button', { name: new RegExp(`^Đang theo dõi ${name}`) })).toBeVisible()
  await expect(followers).toHaveText(new RegExp(`^${before + 1}\\s*người theo dõi`))

  await page.reload()
  await expect(page.getByRole('button', { name: new RegExp(`^Đang theo dõi ${name}`) })).toBeVisible()

  // Their followers list now has the demo user.
  await followers.click()
  await expect(page.getByRole('dialog').getByText('Nguyễn Minh Anh')).toBeVisible()
  await page.keyboard.press('Escape')

  await page.getByRole('button', { name: new RegExp(`^Đang theo dõi ${name}`) }).click()
  await expect(followers).toHaveText(new RegExp(`^${before}\\s*người theo dõi`))
})

test('privacy settings are saved on the server', async ({ page }) => {
  await page.goto('/app/settings/privacy')
  const body = page.getByRole('switch', { name: 'Hiện chỉ số cơ thể' })
  const was = await body.isChecked()
  await body.click()
  await page.getByRole('button', { name: 'Lưu thay đổi' }).click()
  await expect(page.getByText('Đã lưu cài đặt quyền riêng tư')).toBeVisible()

  await page.reload()
  const after = page.getByRole('switch', { name: 'Hiện chỉ số cơ thể' })
  if (was) await expect(after).not.toBeChecked()
  else await expect(after).toBeChecked()
  // Put it back so the test can run again.
  await after.click()
  await page.getByRole('button', { name: 'Lưu thay đổi' }).click()
  await expect(page.getByText('Đã lưu cài đặt quyền riêng tư')).toBeVisible()
})
