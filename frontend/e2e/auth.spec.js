import { DEMO, expect, test, unique } from './fixtures'

test.describe('signed out', () => {
  test.use({ storageState: { cookies: [], origins: [] } })

  test('wrong password shows a message and keeps the user on the login page', async ({ page }) => {
    await page.goto('/app/home')
    await expect(page).toHaveURL(/\/login/)
    await page.getByLabel('Email').fill(DEMO.email)
    await page.getByLabel('Mật khẩu', { exact: true }).fill('sai-mat-khau')
    await page.getByRole('button', { name: 'Đăng nhập' }).click()
    await expect(page.getByRole('alert')).toHaveText('Email hoặc mật khẩu không đúng')
    await expect(page).toHaveURL(/\/login/)
  })

  test('a new user registers, answers the onboarding and gets a calorie target', async ({ page }) => {
    const name = unique('e2e')
    const handle = name.replace(/\W+/g, '')
    await page.goto('/register')
    await page.getByLabel('Họ và tên').fill('Người Thử')
    await page.getByLabel('Tên người dùng').fill(handle)
    await page.getByLabel('Email').fill(`${handle}@titfitness.example`)
    await page.getByLabel('Mật khẩu', { exact: true }).fill('E2e@12345')
    await page.getByLabel('Nhập lại mật khẩu').fill('E2e@12345')
    await page.getByRole('button', { name: 'Tạo tài khoản' }).click()

    await expect(page).toHaveURL(/\/onboarding/)
    await page.getByText('Nữ', { exact: true }).click()
    await page.getByLabel('Ngày sinh').fill('1998-05-20')
    await page.getByLabel('Chiều cao (cm)').fill('160')
    await page.getByLabel('Cân nặng (kg)').fill('55')
    await page.getByRole('button', { name: 'Tiếp tục' }).click()
    await page.getByText('Vừa', { exact: true }).click()
    await page.getByRole('button', { name: 'Tiếp tục' }).click()
    await page.getByText('Giảm cân', { exact: true }).click()
    await page.getByRole('button', { name: 'Tính calo của tôi' }).click()

    await expect(page.getByRole('heading', { name: 'Xong rồi!' })).toBeVisible()
    await expect(page.getByText('Calo mục tiêu mỗi ngày')).toBeVisible()
    await page.getByRole('button', { name: 'Vào dashboard' }).click()
    await expect(page).toHaveURL(/\/app\/home/)
  })
})
