import { describe, expect, it } from 'vitest'
import { labelStep, visibleRange } from './draw'

describe('labelStep', () => {
  it('labels every 5 cells at normal zoom', () => {
    expect(labelStep(12)).toBe(5)
  })

  it('labels every 10 cells when zoomed out', () => {
    expect(labelStep(5)).toBe(10)
  })
})

describe('visibleRange', () => {
  it('clips to the grid', () => {
    const view = { scale: 10, offsetX: 0, offsetY: 0 }
    expect(visibleRange(view, 20, 20, 1000, 1000)).toEqual({ x0: 0, y0: 0, x1: 20, y1: 20 })
  })

  it('only includes cells on screen', () => {
    const view = { scale: 10, offsetX: -55, offsetY: 0 }
    expect(visibleRange(view, 100, 100, 100, 50)).toEqual({ x0: 5, y0: 0, x1: 16, y1: 5 })
  })
})
