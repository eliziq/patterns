import { expect, test, type Page } from '@playwright/test'

/** create a 10x10 pattern, return the canvas box */
async function setup(page: Page) {
  await page.goto('/')
  await page.getByLabel('Width').fill('10')
  await page.getByLabel('Height').fill('10')
  await page.getByRole('button', { name: 'Create' }).click()
  await expect(page.getByText(/px\/cell/)).toBeVisible()

  const canvas = page.getByTestId('pattern-canvas')
  const box = (await canvas.boundingBox())!
  return { canvas, box }
}

/** pixel color at a page point via the canvas */
async function colorAt(page: Page, x: number, y: number) {
  return page.evaluate(
    ([x, y]) => {
      const c = document.querySelector<HTMLCanvasElement>('[data-testid=pattern-canvas]')!
      const r = c.getBoundingClientRect()
      const dpr = c.width / r.width
      const d = c.getContext('2d')!.getImageData((x - r.left) * dpr, (y - r.top) * dpr, 1, 1).data
      return `#${[d[0], d[1], d[2]].map((v) => v.toString(16).padStart(2, '0')).join('')}`
    },
    [x, y],
  )
}

test('draw, erase, fill, undo', async ({ page }) => {
  const { box } = await setup(page)
  const cx = box.x + box.width / 2
  const cy = box.y + box.height / 2
  const ink = '#2f3b39'
  const white = '#ffffff'

  // pencil drag
  await page.mouse.move(cx - 40, cy)
  await page.mouse.down()
  await page.mouse.move(cx + 40, cy, { steps: 2 })
  await page.mouse.up()
  expect(await colorAt(page, cx, cy)).toBe(ink)

  // undo removes the whole stroke
  await page.getByRole('button', { name: 'Undo' }).click()
  expect(await colorAt(page, cx, cy)).toBe(white)
  expect(await colorAt(page, cx - 40, cy)).toBe(white)

  // fill everything, then erase one cell with right click
  await page.keyboard.press('g')
  await page.mouse.click(cx, cy)
  expect(await colorAt(page, cx + 60, cy + 60)).toBe(ink)
  await page.keyboard.press('b')
  await page.mouse.click(cx, cy, { button: 'right' })
  expect(await colorAt(page, cx, cy)).toBe(white)

  // ctrl+z restores the cell
  await page.keyboard.press('Control+z')
  expect(await colorAt(page, cx, cy)).toBe(ink)
})

test('add and pick a color', async ({ page }) => {
  const { box } = await setup(page)
  await page.getByRole('button', { name: 'Add color' }).click()
  await expect(page.getByRole('button', { name: 'Color 3' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
  expect(await colorAt(page, box.x + box.width / 2, box.y + box.height / 2)).toBe('#c0392b')
})
