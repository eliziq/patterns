import { describe, expect, it } from 'vitest'
import { createPattern, setCell, type Pattern } from '../core/pattern'
import { FORMAT, FORMAT_VERSION, fromFile, ImportError, toFile, type PatternFile } from './format'

function sample(): Pattern {
  let p = createPattern({ name: 'Heart', width: 4, height: 2 })
  p = { ...p, palette: ['#ffffff', '#2f3b39', '#ff0000'], cellAspect: 0.75 }
  p = setCell(p, 2, 0, 1)
  p = setCell(p, 3, 0, 1)
  p = setCell(p, 1, 1, 2)
  return p
}

function valid(): PatternFile {
  return {
    format: FORMAT,
    version: FORMAT_VERSION,
    name: 'Test',
    width: 4,
    height: 2,
    cellAspect: 1,
    palette: ['#ffffff', '#000000'],
    rows: ['0011', '0100'],
  }
}

function expectImportError(data: unknown, message?: RegExp) {
  let error: unknown
  try {
    fromFile(data)
  } catch (e) {
    error = e
  }
  expect(error).toBeInstanceOf(ImportError)
  if (message) expect((error as Error).message).toMatch(message)
}

describe('toFile', () => {
  it('writes header and one digit per cell', () => {
    const f = toFile(sample())
    expect(f).toEqual({
      format: 'patterns',
      version: 1,
      name: 'Heart',
      width: 4,
      height: 2,
      cellAspect: 0.75,
      palette: ['#ffffff', '#2f3b39', '#ff0000'],
      rows: ['0011', '0200'],
    })
  })

  it('survives JSON', () => {
    const f = toFile(sample())
    expect(JSON.parse(JSON.stringify(f))).toEqual(f)
  })
})

describe('fromFile', () => {
  it('round trips toFile', () => {
    const p = sample()
    const back = fromFile(JSON.parse(JSON.stringify(toFile(p))))
    expect(back.name).toBe(p.name)
    expect(back.width).toBe(p.width)
    expect(back.height).toBe(p.height)
    expect(back.cellAspect).toBe(p.cellAspect)
    expect(back.palette).toEqual(p.palette)
    expect(back.cells).toBeInstanceOf(Uint8Array)
    expect(Array.from(back.cells)).toEqual(Array.from(p.cells))
  })

  it('gives a new id and fresh updatedAt', () => {
    const p = { ...sample(), updatedAt: 1 }
    const before = Date.now()
    const back = fromFile(toFile(p))
    expect(back.id).not.toBe(p.id)
    expect(back.id).toMatch(/^[0-9a-f-]{36}$/)
    expect(back.updatedAt).toBeGreaterThanOrEqual(before)
  })

  it('parses rows row major', () => {
    const p = fromFile(valid())
    expect(Array.from(p.cells)).toEqual([0, 0, 1, 1, 0, 1, 0, 0])
  })

  it('normalizes palette to lowercase #rrggbb', () => {
    const p = fromFile({ ...valid(), palette: ['#FFF', '#A1b2C3'] })
    expect(p.palette).toEqual(['#ffffff', '#a1b2c3'])
  })

  it('defaults missing or invalid cellAspect to 1', () => {
    const { cellAspect: _omit, ...rest } = valid()
    expect(fromFile(rest).cellAspect).toBe(1)
    expect(fromFile({ ...valid(), cellAspect: 'wide' }).cellAspect).toBe(1)
    expect(fromFile({ ...valid(), cellAspect: 0 }).cellAspect).toBe(1)
    expect(fromFile({ ...valid(), cellAspect: -2 }).cellAspect).toBe(1)
    expect(fromFile({ ...valid(), cellAspect: Infinity }).cellAspect).toBe(1)
  })

  it('uses Untitled for empty or missing name', () => {
    const { name: _omit, ...rest } = valid()
    expect(fromFile(rest).name).toBe('Untitled')
    expect(fromFile({ ...valid(), name: '   ' }).name).toBe('Untitled')
    expect(fromFile({ ...valid(), name: 42 }).name).toBe('Untitled')
    expect(fromFile({ ...valid(), name: '  Rose ' }).name).toBe('Rose')
  })

  it('accepts older or equal versions and max sizes', () => {
    const rows = Array.from({ length: 100 }, () => '0'.repeat(100))
    const p = fromFile({ ...valid(), width: 100, height: 100, rows })
    expect(p.cells.length).toBe(10000)
  })

  describe('rejects', () => {
    it('non objects', () => {
      expectImportError(null, /not a pattern file/i)
      expectImportError('hello', /not a pattern file/i)
      expectImportError(42, /not a pattern file/i)
      expectImportError([1, 2], /not a pattern file/i)
    })

    it('wrong format tag', () => {
      expectImportError({ ...valid(), format: 'other' }, /not a pattern file/i)
      const { format: _omit, ...rest } = valid()
      expectImportError(rest, /not a pattern file/i)
    })

    it('newer or invalid version', () => {
      expectImportError({ ...valid(), version: FORMAT_VERSION + 1 }, /newer version/i)
      expectImportError({ ...valid(), version: '1' }, /version/i)
      expectImportError({ ...valid(), version: 0 }, /version/i)
      expectImportError({ ...valid(), version: 1.5 }, /version/i)
    })

    it('bad width or height', () => {
      for (const width of [0, 101, 2.5, '4', null]) {
        expectImportError({ ...valid(), width }, /width/i)
      }
      for (const height of [0, 101, 1.5, '2', undefined]) {
        expectImportError({ ...valid(), height }, /height/i)
      }
    })

    it('bad palette', () => {
      expectImportError({ ...valid(), palette: '#fff' }, /palette/i)
      expectImportError({ ...valid(), palette: [] }, /palette/i)
      expectImportError(
        { ...valid(), palette: ['#000', '#111', '#222', '#333', '#444', '#555'] },
        /palette/i,
      )
      expectImportError({ ...valid(), palette: ['#fff', 'red'] }, /color/i)
      expectImportError({ ...valid(), palette: ['#ffff', '#000'] }, /color/i)
      expectImportError({ ...valid(), palette: ['#ggg', '#000'] }, /color/i)
      expectImportError({ ...valid(), palette: ['#fff', 3] }, /color/i)
    })

    it('row count mismatch', () => {
      expectImportError({ ...valid(), rows: ['0011'] }, /rows/i)
      expectImportError({ ...valid(), rows: '0011' }, /rows/i)
    })

    it('row length mismatch', () => {
      expectImportError({ ...valid(), rows: ['0011', '010'] }, /row 2/i)
      expectImportError({ ...valid(), rows: ['0011', 1234] }, /row 2/i)
    })

    it('non digit chars', () => {
      expectImportError({ ...valid(), rows: ['00a1', '0100'] }, /row 1/i)
    })

    it('index outside palette', () => {
      expectImportError({ ...valid(), rows: ['0012', '0100'] }, /row 1/i)
    })
  })
})
