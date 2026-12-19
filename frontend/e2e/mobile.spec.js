import { expect, test } from './fixtures'

test('dashboard, bottom navigation and the detail sheet work on a phone', async ({ page }) => {
  await page.goto('/app/home')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await page.getByRole('navigation').getByRole('link', { name: 'Bài tập' }).click()
  await expect(page).toHaveURL(/\/app\/exercises/)
  await page.getByRole('button', { name: /^Xem chi tiết/ }).first().click()
  const sheet = page.getByRole('dialog', { name: 'Chi tiết bài tập' })
  await expect(sheet).toBeVisible()
  await expect(sheet.getByRole('heading', { name: 'Cách tập' })).toBeVisible()
  await sheet.getByRole('button', { name: /Đóng/ }).click()
  await expect(page).not.toHaveURL(/selected=/)
})
