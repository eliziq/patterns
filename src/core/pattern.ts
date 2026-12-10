export const MAX_SIZE = 100
export const MAX_COLORS = 5

export type Pattern = {
  id: string
  name: string
  width: number
  height: number
  /** cell width / height, 1 = square */
  cellAspect: number
  /** hex colors, index 0 = background */
  palette: string[]
  /** palette index per cell, row major */
  cells: Uint8Array
  updatedAt: number
}

export const DEFAULT_INK = '#2f3b39'

export type NewPatternInput = {
  name: string
  width: number
  height: number
  background?: string
}

export function validateSize(n: number): string | null {
  if (!Number.isInteger(n)) return 'Must be a whole number'
  if (n < 1 || n > MAX_SIZE) return `Must be between 1 and ${MAX_SIZE}`
  return null
}

export function createPattern({
  name,
  width,
  height,
  background = '#ffffff',
}: NewPatternInput): Pattern {
  const error = validateSize(width) ?? validateSize(height)
  if (error) throw new Error(`Invalid size ${width}x${height}: ${error}`)
  return {
    id: crypto.randomUUID(),
    name: name.trim() || 'Untitled',
    width,
    height,
    cellAspect: 1,
    palette: [background, DEFAULT_INK],
    cells: new Uint8Array(width * height),
    updatedAt: Date.now(),
  }
}

export function inBounds(p: Pattern, x: number, y: number): boolean {
  return x >= 0 && y >= 0 && x < p.width && y < p.height
}

export function getCell(p: Pattern, x: number, y: number): number | undefined {
  return inBounds(p, x, y) ? p.cells[y * p.width + x] : undefined
}

export function setCell(p: Pattern, x: number, y: number, value: number): Pattern {
  if (!inBounds(p, x, y) || getCell(p, x, y) === value) return p
  const cells = p.cells.slice()
  cells[y * p.width + x] = value
  return { ...p, cells, updatedAt: Date.now() }
}
