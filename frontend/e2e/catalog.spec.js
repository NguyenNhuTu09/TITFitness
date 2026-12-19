import { expect, test, unique } from './fixtures'

test('library filters by type and opens a detail with its steps', async ({ page }) => {
  await page.goto('/app/menu')
  await page.getByRole('group', { name: 'Loại món' }).getByRole('button', { name: /^Salad/ }).click()
  await expect(page).toHaveURL(/type=Salad/)
  const cards = page.getByRole('button', { name: /^Xem chi tiết/ })
  await expect(cards.first()).toBeVisible()
  await cards.first().click()
  await expect(page).toHaveURL(/selected=/)
  const detail = page.getByRole('article')
  await expect(detail.getByText('Salad', { exact: true })).toBeVisible()
  await expect(detail.getByRole('heading', { name: 'Cách làm' })).toBeVisible()
})

test('create a food, edit it and delete it', async ({ page }) => {
  const name = unique('Salad ức gà')
  await page.goto('/app/home')
  await page.getByRole('button', { name: 'Tạo mới' }).first().click()
  await page.getByRole('menuitem', { name: 'Món ăn mới' }).click()
  await expect(page).toHaveURL(/\/app\/menu\/new/)

  // 1. Basics, with a photo.
  await page.getByLabel('Tên món').fill(name)
  await page.getByLabel('Loại món').fill('Salad')
  await page.locator('input[type=file]').first().setInputFiles({ name: 'salad.png', mimeType: 'image/png', buffer: Buffer.from('x') })
  await expect(page.getByRole('img', { name: 'Ảnh ảnh món ăn' })).toHaveAttribute('src', /e2e-uploads/)
  await page.getByRole('button', { name: 'Tiếp tục' }).click()

  // 2. Ingredients and calories.
  await page.getByLabel('Khẩu phần (người)').fill('2')
  await page.getByLabel('Tổng calo (kcal)').fill('760')
  await expect(page.getByText('≈ 380 kcal mỗi người').first()).toBeVisible()
  await page.getByLabel('Nguyên liệu chính').fill('Ức gà, xà lách')
  await page.getByRole('button', { name: 'Protein' }).click()
  await page.getByRole('button', { name: 'Tiếp tục' }).click()

  // 3. Steps, reordered before saving.
  await page.getByLabel('Bước nấu 1', { exact: true }).fill('Trộn tất cả với sốt mè')
  await page.getByRole('button', { name: 'Thêm bước' }).click()
  await page.getByLabel('Bước nấu 2', { exact: true }).fill('Luộc gà và xé nhỏ')
  await page.getByRole('button', { name: 'Chuyển bước nấu 2 lên' }).click()
  await page.getByRole('button', { name: 'Đăng món ăn' }).click()

  await expect(page).toHaveURL(/\/app\/menu\?selected=/)
  const detail = page.getByRole('article', { name: `Chi tiết ${name}` })
  await expect(detail.getByRole('heading', { name })).toBeVisible()
  await expect(detail.getByText('380 kcal')).toBeVisible()
  await expect(detail.getByRole('listitem').filter({ hasText: 'Luộc gà' })).toContainText('1')

  // Edit the name.
  await detail.getByRole('link', { name: 'Sửa món ăn' }).click()
  await expect(page.getByLabel('Tên món')).toHaveValue(name)
  await page.getByLabel('Tên món').fill(`${name} (sửa)`)
  await page.getByRole('button', { name: 'Tiếp tục' }).click()
  await page.getByRole('button', { name: 'Tiếp tục' }).click()
  await expect(page.getByLabel('Bước nấu 1', { exact: true })).toHaveValue('Luộc gà và xé nhỏ')
  await page.getByRole('button', { name: 'Lưu thay đổi' }).click()
  const edited = page.getByRole('article', { name: `Chi tiết ${name} (sửa)` })
  await expect(edited).toBeVisible()

  // Delete it.
  await edited.getByRole('button', { name: 'Xoá' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Xoá' }).click()
  await expect(page.getByText(`Đã xoá ${name} (sửa)`)).toBeVisible()
  await expect(page.getByRole('heading', { name: `${name} (sửa)` })).toHaveCount(0)
})
