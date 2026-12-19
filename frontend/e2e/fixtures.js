import { test as base, expect } from '@playwright/test'

export const DEMO = { email: 'minhanh@titfitness.example', password: 'Demo@12345' }

/** A tiny valid PNG, used as the "uploaded" photo. */
export const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
)

/**
 * Every test fails on an uncaught page error or console error, and image uploads are answered locally so the
 * tests need no Cloudinary account.
 */
export const test = base.extend({
  page: async ({ page }, use) => {
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('console', (message) => {
      if (message.type() === 'error' && !/Failed to load resource/.test(message.text())) errors.push(message.text())
    })
    await page.route('**/api/v1/media/images', (route) =>
      route.fulfill({ status: 201, json: { url: `${new URL(page.url()).origin}/e2e-uploads/${Date.now()}.png` } }))
    await page.route('**/e2e-uploads/**', (route) => route.fulfill({ status: 200, contentType: 'image/png', body: PNG }))
    // Pictures from the demo data live on other sites; skip them so tests don't depend on the network.
    await page.route(/^https:\/\/(?!localhost)/, (route) => route.abort())
    await use(page)
    expect(errors, 'errors in the browser console').toEqual([])
  },
})

export { expect }

/** A name no earlier run has used, so tests can run again against the same database. */
export const unique = (prefix) => `${prefix} ${Date.now().toString(36)}`
