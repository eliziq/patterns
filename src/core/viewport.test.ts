import { describe, expect, it } from 'vitest'
import {
  fitView,
  screenToCell,
  screenToCellRaw,
  zoomAt,
  MIN_SCALE,
  MAX_SCALE,
  RULER,
} from './viewport'

describe('fitView', () => {
  it('fits grid into area and centers it', () => {
    const v = fitView(10, 5, RULER + 200, RULER + 200)
    expect(v.scale).toBeLessThanOrEqual(20)
    expect(v.offsetX).toBeGreaterThanOrEqual(RULER)
    expect(v.offsetY).toBeGreaterThan(v.offsetX)
  })

  it('clamps scale', () => {
    expect(fitView(100, 100, 50, 50).scale).toBe(MIN_SCALE)
    expect(fitView(1, 1, 5000, 5000).scale).toBe(MAX_SCALE)
  })
})

describe('screenToCell', () => {
  const view = { scale: 10, offsetX: 50, offsetY: 30 }

  it('maps screen point to cell', () => {
    expect(screenToCell(view, 50, 30, 5, 5)).toEqual({ x: 0, y: 0 })
    expect(screenToCell(view, 79, 59, 5, 5)).toEqual({ x: 2, y: 2 })
  })

  it('raw version keeps cells outside grid', () => {
    expect(screenToCellRaw(view, 40, 30)).toEqual({ x: -1, y: 0 })
  })

  it('returns null outside grid', () => {
    expect(screenToCell(view, 49, 30, 5, 5)).toBeNull()
    expect(screenToCell(view, 100, 30, 5, 5)).toBeNull()
  })
})

describe('zoomAt', () => {
  it('keeps the point under cursor fixed', () => {
    const view = { scale: 10, offsetX: 50, offsetY: 30 }
    const z = zoomAt(view, 2, 100, 80)
    expect(z.scale).toBe(20)
    // cell coordinate under cursor stays the same
    expect((100 - z.offsetX) / z.scale).toBeCloseTo((100 - view.offsetX) / view.scale)
    expect((80 - z.offsetY) / z.scale).toBeCloseTo((80 - view.offsetY) / view.scale)
  })

  it('clamps scale and leaves view unchanged at the limit', () => {
    const view = { scale: MAX_SCALE, offsetX: 0, offsetY: 0 }
    expect(zoomAt(view, 2, 10, 10)).toBe(view)
  })
})
