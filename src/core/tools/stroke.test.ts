import { describe, expect, it } from 'vitest'
import { createPattern, getCell } from '../pattern'
import { extendStroke, startStroke, strokeEdit } from './stroke'

describe('stroke', () => {
  it('paints start cell', () => {
    const { pattern } = startStroke(createPattern({ name: 'x', width: 5, height: 5 }), 1, 1, 1)
    expect(getCell(pattern, 1, 1)).toBe(1)
  })

  it('fills gaps between far pointer moves', () => {
    const s = startStroke(createPattern({ name: 'x', width: 5, height: 5 }), 0, 0, 1)
    const { pattern } = extendStroke(s.pattern, s.stroke, 4, 0)
    expect([0, 1, 2, 3, 4].map((x) => getCell(pattern, x, 0))).toEqual([1, 1, 1, 1, 1])
  })

  it('skips cells outside the grid', () => {
    const s = startStroke(createPattern({ name: 'x', width: 3, height: 1 }), 1, 0, 1)
    const { pattern } = extendStroke(s.pattern, s.stroke, 6, 0)
    expect([...pattern.cells]).toEqual([0, 1, 1])
  })

  it('produces one edit with original values', () => {
    const p0 = createPattern({ name: 'x', width: 3, height: 1 })
    const s = startStroke(p0, 0, 0, 1)
    const e = extendStroke(s.pattern, s.stroke, 1, 0)
    const back = extendStroke(e.pattern, e.stroke, 0, 0) // revisit cell
    expect(strokeEdit(back.pattern, back.stroke)).toEqual({
      kind: 'cells',
      changes: [
        { i: 0, from: 0, to: 1 },
        { i: 1, from: 0, to: 1 },
      ],
    })
  })

  it('produces empty edit when nothing changed', () => {
    const p0 = createPattern({ name: 'x', width: 3, height: 1 })
    const s = startStroke(p0, 0, 0, 0)
    expect(strokeEdit(s.pattern, s.stroke)).toEqual({ kind: 'cells', changes: [] })
  })
})
