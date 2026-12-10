import { describe, expect, it } from 'vitest'
import { createPattern, type Pattern } from '../pattern'
import { floodFill } from './fill'

/** build pattern from rows like '0010' */
function fromRows(rows: string[]): Pattern {
  const p = createPattern({ name: 'x', width: rows[0].length, height: rows.length })
  p.cells.set(rows.join('').split('').map(Number))
  return p
}

const indices = (changes: { i: number }[]) => changes.map((c) => c.i).sort((a, b) => a - b)

describe('floodFill', () => {
  it('fills the connected area only', () => {
    const p = fromRows(['001', '010', '100'])
    // top left region: (0,0) (1,0) (0,1)
    expect(indices(floodFill(p, 0, 0, 2))).toEqual([0, 1, 3])
  })

  it('does not leak through diagonals', () => {
    const p = fromRows(['01', '10'])
    expect(indices(floodFill(p, 0, 0, 2))).toEqual([0])
  })

  it('records from and to values', () => {
    const p = fromRows(['11'])
    expect(floodFill(p, 0, 0, 0)).toEqual(
      expect.arrayContaining([
        { i: 0, from: 1, to: 0 },
        { i: 1, from: 1, to: 0 },
      ]),
    )
  })

  it('returns nothing when color is the same or out of bounds', () => {
    const p = fromRows(['00'])
    expect(floodFill(p, 0, 0, 0)).toEqual([])
    expect(floodFill(p, 5, 0, 1)).toEqual([])
  })

  it('fills a full 100x100 grid', () => {
    const p = createPattern({ name: 'x', width: 100, height: 100 })
    expect(floodFill(p, 50, 50, 1)).toHaveLength(10_000)
  })
})
