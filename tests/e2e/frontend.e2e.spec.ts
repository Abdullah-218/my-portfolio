import { test, expect } from '@playwright/test'

test.describe('Public site', () => {
  test('homepage renders the profile and featured work', async ({ page }) => {
    await page.goto('http://localhost:3000')

    await expect(page).toHaveTitle(/Abdullah/)

    const heading = page.locator('h1').first()
    await expect(heading).toHaveText('Abdullah')

    await expect(page.locator('.project-card').first()).toBeVisible()
  })

  test('projects index lists published projects', async ({ page }) => {
    await page.goto('http://localhost:3000/projects')

    await expect(page.locator('h1').first()).toHaveText('Projects')
    await expect(page.locator('.project-card').first()).toBeVisible()
  })
})
