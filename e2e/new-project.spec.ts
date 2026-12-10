import { expect, test } from '@playwright/test'

test('create a pattern, hover and zoom', async ({ page }) => {
  await page.goto('/')
  await page.getByLabel('Name').fill('Scarf')
  await page.getByLabel('Width').fill('30')
  await page.getByLabel('Height').fill('20')
  await page.getByRole('button', { name: 'Create' }).click()

  const canvas = page.getByTestId('pattern-canvas')
  await expect(canvas).toBeVisible()
  await expect(page.getByText('30 × 20')).toBeVisible()
  await expect(page.getByText('Scarf')).toBeVisible()

  // hover the canvas center shows a cell
  const box = (await canvas.boundingBox())!
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await expect(page.getByTestId('hover-cell')).toHaveText(/col \d+, row \d+/)

  // zoom in changes scale
  const scaleText = page.getByText(/px\/cell/)
  const before = await scaleText.textContent()
  await page.getByRole('button', { name: 'Zoom in' }).click()
  await expect(scaleText).not.toHaveText(before!)
})

test('rejects invalid size', async ({ page }) => {
  await page.goto('/')
  await page.getByLabel('Width').fill('500')
  await page.getByRole('button', { name: 'Create' }).click()
  await expect(page.getByRole('alert')).toContainText('between 1 and 100')
})
