import { describe, expect, it } from 'vitest'
import { addColor, setColor } from './palette'
import { MAX_COLORS } from './pattern'

describe('palette', () => {
  it('adds a color', () => {
    expect(addColor(['#ffffff'], '#FF0000')).toEqual(['#ffffff', '#ff0000'])
  })

  it('refuses beyond max colors', () => {
    const full = Array.from({ length: MAX_COLORS }, () => '#000000')
    expect(addColor(full, '#ffffff')).toBeNull()
  })

  it('sets a color without mutating', () => {
    const p = ['#ffffff', '#000000']
    expect(setColor(p, 1, '#123456')).toEqual(['#ffffff', '#123456'])
    expect(p[1]).toBe('#000000')
  })

  it('returns same array when unchanged or index invalid', () => {
    const p = ['#ffffff']
    expect(setColor(p, 0, '#FFFFFF')).toBe(p)
    expect(setColor(p, 3, '#000000')).toBe(p)
  })
})
