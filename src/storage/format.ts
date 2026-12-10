import { MAX_COLORS, MAX_SIZE, type Pattern } from '../core/pattern'

export const FORMAT = 'patterns'
export const FORMAT_VERSION = 1

/** JSON file shape. rows: one string per row, one digit (palette index) per cell. */
export type PatternFile = {
  format: typeof FORMAT
  version: number
  name: string
  width: number
  height: number
  cellAspect: number
  palette: string[]
  rows: string[]
}

/** Readable message for the user. */
export class ImportError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ImportError'
  }
}

export function toFile(p: Pattern): PatternFile {
  const rows: string[] = []
  for (let y = 0; y < p.height; y++) {
    rows.push(Array.from(p.cells.subarray(y * p.width, (y + 1) * p.width)).join(''))
  }
  return {
    format: FORMAT,
    version: FORMAT_VERSION,
    name: p.name,
    width: p.width,
    height: p.height,
    cellAspect: p.cellAspect,
    palette: [...p.palette],
    rows,
  }
}

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i

/** Lowercase #rrggbb, or null if not a hex color. */
function normalizeHex(value: unknown): string | null {
  if (typeof value !== 'string' || !HEX.test(value)) return null
  const v = value.toLowerCase()
  return v.length === 4 ? `#${v[1]}${v[1]}${v[2]}${v[2]}${v[3]}${v[3]}` : v
}

function checkSize(value: unknown, label: string): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1 || value > MAX_SIZE) {
    throw new ImportError(`${label} must be a whole number from 1 to ${MAX_SIZE}`)
  }
  return value
}

/** Validate and convert. Gives a new id and updatedAt. Throws ImportError. */
export function fromFile(data: unknown): Pattern {
  if (typeof data !== 'object' || data === null || Array.isArray(data)) {
    throw new ImportError('This is not a pattern file')
  }
  const d = data as Record<string, unknown>
  if (d.format !== FORMAT) throw new ImportError('This is not a pattern file')
  if (typeof d.version !== 'number' || !Number.isInteger(d.version) || d.version < 1) {
    throw new ImportError('Unknown file version')
  }
  if (d.version > FORMAT_VERSION) {
    throw new ImportError('File was made with a newer version of the app')
  }

  const width = checkSize(d.width, 'Width')
  const height = checkSize(d.height, 'Height')

  if (!Array.isArray(d.palette) || d.palette.length < 1 || d.palette.length > MAX_COLORS) {
    throw new ImportError(`Palette must have 1 to ${MAX_COLORS} colors`)
  }
  const palette: string[] = []
  for (const c of d.palette) {
    const hex = normalizeHex(c)
    if (!hex) throw new ImportError(`Invalid color in palette: ${String(c)}`)
    palette.push(hex)
  }

  if (!Array.isArray(d.rows) || d.rows.length !== height) {
    throw new ImportError(`Expected ${height} rows`)
  }
  const cells = new Uint8Array(width * height)
  d.rows.forEach((row: unknown, y) => {
    if (typeof row !== 'string' || row.length !== width) {
      throw new ImportError(`Row ${y + 1} must have ${width} cells`)
    }
    for (let x = 0; x < width; x++) {
      const code = row.charCodeAt(x) - 48
      if (code < 0 || code > 9 || code >= palette.length) {
        throw new ImportError(`Row ${y + 1} has an invalid cell: ${row[x]}`)
      }
      cells[y * width + x] = code
    }
  })

  const aspect = d.cellAspect
  const cellAspect =
    typeof aspect === 'number' && Number.isFinite(aspect) && aspect > 0 ? aspect : 1
  const name = typeof d.name === 'string' && d.name.trim() ? d.name.trim() : 'Untitled'

  return {
    id: crypto.randomUUID(),
    name,
    width,
    height,
    cellAspect,
    palette,
    cells,
    updatedAt: Date.now(),
  }
}
