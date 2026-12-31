import { test, expect } from '@playwright/test'
test('title screen loads and experiment begins', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByText("DON'T TRUST ME")).toBeVisible()
  await page.getByRole('button', { name: /BEGIN EXPERIMENT/i }).click()
  await expect(page.getByText(/INITIALIZING SUBJECT SESSION/i)).toBeVisible()
})
