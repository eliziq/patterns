import { expect, test, type Page } from '@playwright/test'

const INK = '#2f3b39'
const WHITE = '#ffffff'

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

async function create(page: Page, name: string) {
  await page.getByLabel('Name').fill(name)
  await page.getByLabel('Width').fill('10')
  await page.getByLabel('Height').fill('10')
  await page.getByRole('button', { name: 'Create' }).click()
  await expect(page.getByText(/px\/cell/)).toBeVisible()
}

async function center(page: Page) {
  const box = (await page.getByTestId('pattern-canvas').boundingBox())!
  return { cx: box.x + box.width / 2, cy: box.y + box.height / 2 }
}

/** pencil click at the canvas center, then wait for autosave */
async function drawCenter(page: Page) {
  const { cx, cy } = await center(page)
  await page.mouse.click(cx, cy)
  expect(await colorAt(page, cx, cy)).toBe(INK)
  await expect(page.getByRole('status')).toHaveText('Saved')
}

test('restores the last pattern after reload', async ({ page }) => {
  await page.goto('/')
  await create(page, 'Scarf')
  await drawCenter(page)

  await page.reload()
  await expect(page.getByText(/px\/cell/)).toBeVisible()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.getByText('Scarf')).toBeVisible()
  const { cx, cy } = await center(page)
  expect(await colorAt(page, cx, cy)).toBe(INK)
  expect(await colorAt(page, cx + 60, cy + 60)).toBe(WHITE)
})

test('export downloads a file that imports back', async ({ page }) => {
  await page.goto('/')
  await create(page, 'Scarf')
  await drawCenter(page)

  const downloadEvent = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export' }).click()
  const download = await downloadEvent
  expect(download.suggestedFilename()).toBe('scarf.pattern.json')
  const file = await download.path()

  // switch to a blank pattern, then import the export
  await page.getByRole('button', { name: 'New' }).click()
  await create(page, 'Blank')
  await expect(page.getByText('Blank')).toBeVisible()

  await page.getByRole('button', { name: 'Open' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByText('Scarf')).toBeVisible()
  await dialog.getByTestId('import-input').setInputFiles(file)

  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.getByText('Scarf')).toBeVisible()
  const { cx, cy } = await center(page)
  expect(await colorAt(page, cx, cy)).toBe(INK)

  // the import is saved as its own project
  await page.getByRole('button', { name: 'Open' }).click()
  await expect(dialog.getByRole('listitem')).toHaveCount(3)
})

test('lists saved projects on start, deletes the open one', async ({ page }) => {
  await page.goto('/')
  await create(page, 'Hat')
  await drawCenter(page)

  // forget the last open id: start shows the list instead of the new dialog
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Projects' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Close' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Open', exact: true }).last().click()
  await expect(page.getByText(/px\/cell/)).toBeVisible()

  await page.getByRole('button', { name: 'Open' }).click()
  page.once('dialog', (d) => d.accept())
  await page.getByRole('button', { name: 'Delete Hat' }).click()

  // nothing open and nothing saved: list shows the empty state
  await expect(page.getByText(/No saved projects/)).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'New pattern' })).toBeVisible()
})
