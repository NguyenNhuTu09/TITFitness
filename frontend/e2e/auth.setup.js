import { test as setup, expect } from '@playwright/test'
import { DEMO } from './fixtures'

setup('sign in as the demo user', async ({ page }) => {
  await page.goto('/login')
  await page.getByLabel('Email').fill(DEMO.email)
  await page.getByLabel('Mật khẩu', { exact: true }).fill(DEMO.password)
  await page.getByRole('button', { name: 'Đăng nhập' }).click()
  await expect(page).toHaveURL(/\/app\/home/)
  await page.context().storageState({ path: 'e2e/.auth/user.json' })
})
