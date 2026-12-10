import { describe, expect, it } from 'vitest'
import { lineCells } from './line'

describe('lineCells', () => {
  it('returns single cell for same point', () => {
    expect(lineCells(2, 3, 2, 3)).toEqual([[2, 3]])
  })

  it('connects horizontal points without gaps', () => {
    expect(lineCells(0, 0, 3, 0)).toEqual([
      [0, 0],
      [1, 0],
      [2, 0],
      [3, 0],
    ])
  })

  it('connects diagonal points both ways', () => {
    expect(lineCells(2, 2, 0, 0)).toEqual([
      [2, 2],
      [1, 1],
      [0, 0],
    ])
  })

  it('covers every column on a shallow line', () => {
    const cells = lineCells(0, 0, 6, 2)
    expect(cells.map(([x]) => x)).toEqual([0, 1, 2, 3, 4, 5, 6])
  })
})
