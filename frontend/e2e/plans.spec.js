import { expect, test, unique } from './fixtures'

test('create a plan, add a meal to the first day and tick it', async ({ page }) => {
  const name = unique('Tuần thử')
  await page.goto('/app/plans?new=1')
  const form = page.getByRole('dialog')
  await form.getByLabel('Tên kế hoạch').fill(name)
  await form.getByRole('button', { name: '1 tuần' }).click()
  await form.getByRole('button', { name: 'Tạo kế hoạch' }).click()

  await expect(page).toHaveURL(/\/app\/plans\/[^/?]+/)
  await expect(page.getByRole('heading', { name })).toBeVisible()
  const firstDay = page.locator('main section').first()
  await firstDay.getByRole('button', { name: 'Thêm', exact: true }).click()

  const add = page.getByRole('dialog')
  await add.getByRole('searchbox', { name: 'Tìm món ăn' }).fill('phở')
  await add.getByRole('list', { name: 'Kết quả' }).getByRole('button', { name: /^Phở bò/ }).click()
  await add.getByRole('button', { name: /^Thêm Phở/ }).click()
  await expect(page.getByText(/Đã thêm/)).toBeVisible()
  await page.keyboard.press('Escape')

  const tick = firstDay.getByRole('button', { name: /^Đánh dấu đã xong Phở/ })
  await tick.click()
  await expect(firstDay.getByRole('button', { name: /^Bỏ tick Phở/ })).toBeVisible()
  // Saved on the server too: still ticked after a reload.
  await page.reload()
  await expect(page.locator('main section').first().getByRole('button', { name: /^Bỏ tick Phở/ })).toBeVisible()
})
