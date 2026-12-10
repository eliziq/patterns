import { describe, expect, it } from 'vitest'
import { createPattern, getCell, setCell, validateSize, DEFAULT_INK, MAX_SIZE } from './pattern'

describe('validateSize', () => {
  it('accepts sizes in range', () => {
    expect(validateSize(1)).toBeNull()
    expect(validateSize(MAX_SIZE)).toBeNull()
  })

  it('rejects out of range or non integer', () => {
    expect(validateSize(0)).toMatch(/between/)
    expect(validateSize(MAX_SIZE + 1)).toMatch(/between/)
    expect(validateSize(2.5)).toMatch(/whole/)
    expect(validateSize(Number.NaN)).toMatch(/whole/)
  })
})

describe('createPattern', () => {
  it('creates blank pattern with background and ink colors', () => {
    const p = createPattern({ name: 'Test', width: 3, height: 2 })
    expect(p.width).toBe(3)
    expect(p.height).toBe(2)
    expect(p.cellAspect).toBe(1)
    expect(p.palette).toEqual(['#ffffff', DEFAULT_INK])
    expect(p.cells).toHaveLength(6)
    expect([...p.cells].every((c) => c === 0)).toBe(true)
    expect(p.id).toBeTruthy()
  })

  it('trims name and falls back to default', () => {
    expect(createPattern({ name: '  A  ', width: 1, height: 1 }).name).toBe('A')
    expect(createPattern({ name: ' ', width: 1, height: 1 }).name).toBe('Untitled')
  })

  it('throws on invalid size', () => {
    expect(() => createPattern({ name: 'x', width: 0, height: 5 })).toThrow()
  })
})

describe('getCell / setCell', () => {
  it('reads and writes row major', () => {
    const p = createPattern({ name: 'x', width: 3, height: 2 })
    const q = setCell(p, 2, 1, 1)
    expect(getCell(q, 2, 1)).toBe(1)
    expect(q.cells[5]).toBe(1)
  })

  it('does not mutate the original', () => {
    const p = createPattern({ name: 'x', width: 2, height: 2 })
    setCell(p, 0, 0, 1)
    expect(getCell(p, 0, 0)).toBe(0)
  })

  it('returns same pattern when value unchanged or out of bounds', () => {
    const p = createPattern({ name: 'x', width: 2, height: 2 })
    expect(setCell(p, 0, 0, 0)).toBe(p)
    expect(setCell(p, 5, 0, 1)).toBe(p)
    expect(getCell(p, -1, 0)).toBeUndefined()
  })
})
