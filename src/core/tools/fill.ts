import type { CellChange } from '../edit'
import { getCell, type Pattern } from '../pattern'

/** 4-connected flood fill. Returns changes, does not modify the pattern. */
export function floodFill(p: Pattern, x: number, y: number, value: number): CellChange[] {
  const target = getCell(p, x, y)
  if (target === undefined || target === value) return []

  const { width, height, cells } = p
  const seen = new Uint8Array(cells.length)
  const stack = [y * width + x]
  const changes: CellChange[] = []
  seen[stack[0]] = 1

  while (stack.length) {
    const i = stack.pop()!
    changes.push({ i, from: target, to: value })
    const cx = i % width
    const cy = (i - cx) / width
    const next = [
      cx > 0 ? i - 1 : -1,
      cx < width - 1 ? i + 1 : -1,
      cy > 0 ? i - width : -1,
      cy < height - 1 ? i + width : -1,
    ]
    for (const n of next) {
      if (n >= 0 && !seen[n] && cells[n] === target) {
        seen[n] = 1
        stack.push(n)
      }
    }
  }
  return changes
}
