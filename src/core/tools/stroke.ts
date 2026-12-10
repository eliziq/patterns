import type { Edit } from '../edit'
import { inBounds, type Pattern } from '../pattern'
import { lineCells } from './line'

/** In progress pencil/eraser drag. */
export type Stroke = {
  value: number
  /** cell index -> value before the stroke */
  original: Map<number, number>
  last: { x: number; y: number }
}

type Result = { pattern: Pattern; stroke: Stroke }

function paint(p: Pattern, stroke: Stroke, points: [number, number][]): Pattern {
  let cells: Uint8Array | null = null
  for (const [x, y] of points) {
    if (!inBounds(p, x, y)) continue
    const i = y * p.width + x
    if (p.cells[i] === stroke.value) continue
    cells ??= p.cells.slice()
    if (!stroke.original.has(i)) stroke.original.set(i, p.cells[i])
    cells[i] = stroke.value
  }
  return cells ? { ...p, cells, updatedAt: Date.now() } : p
}

export function startStroke(p: Pattern, x: number, y: number, value: number): Result {
  const stroke: Stroke = { value, original: new Map(), last: { x, y } }
  return { pattern: paint(p, stroke, [[x, y]]), stroke }
}

/** Paint a line from the last point, so fast moves leave no gaps. */
export function extendStroke(p: Pattern, stroke: Stroke, x: number, y: number): Result {
  const points = lineCells(stroke.last.x, stroke.last.y, x, y).slice(1)
  const next = { ...stroke, last: { x, y } }
  return { pattern: paint(p, next, points), stroke: next }
}

export function strokeEdit(p: Pattern, stroke: Stroke): Edit {
  const changes = []
  for (const [i, from] of stroke.original) {
    if (p.cells[i] !== from) changes.push({ i, from, to: p.cells[i] })
  }
  return { kind: 'cells', changes }
}
