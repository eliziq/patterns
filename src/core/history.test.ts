import { describe, expect, it } from 'vitest'
import { applyEdit, type Edit } from './edit'
import { emptyHistory, record, redo, undo, HISTORY_LIMIT } from './history'
import { createPattern, getCell } from './pattern'

const base = () => createPattern({ name: 'x', width: 3, height: 3 })
const cellEdit: Edit = { kind: 'cells', changes: [{ i: 4, from: 0, to: 1 }] }

describe('applyEdit', () => {
  it('applies cell changes forward and back', () => {
    const p = applyEdit(base(), cellEdit, 1)
    expect(getCell(p, 1, 1)).toBe(1)
    expect(getCell(applyEdit(p, cellEdit, -1), 1, 1)).toBe(0)
  })

  it('applies palette changes forward and back', () => {
    const p = base()
    const edit: Edit = { kind: 'palette', from: p.palette, to: [...p.palette, '#ff0000'] }
    const q = applyEdit(p, edit, 1)
    expect(q.palette).toHaveLength(p.palette.length + 1)
    expect(applyEdit(q, edit, -1).palette).toEqual(p.palette)
  })
})

describe('history', () => {
  it('undo and redo restore pattern', () => {
    const p0 = base()
    const p1 = applyEdit(p0, cellEdit, 1)
    const h = record(emptyHistory, cellEdit)

    const u = undo(h, p1)!
    expect(getCell(u.pattern, 1, 1)).toBe(0)
    expect(u.history.past).toHaveLength(0)

    const r = redo(u.history, u.pattern)!
    expect(getCell(r.pattern, 1, 1)).toBe(1)
  })

  it('returns null when nothing to undo or redo', () => {
    expect(undo(emptyHistory, base())).toBeNull()
    expect(redo(emptyHistory, base())).toBeNull()
  })

  it('new edit clears redo stack', () => {
    const h = undo(record(emptyHistory, cellEdit), base())!.history
    expect(h.future).toHaveLength(1)
    expect(record(h, cellEdit).future).toHaveLength(0)
  })

  it('ignores empty cell edits', () => {
    expect(record(emptyHistory, { kind: 'cells', changes: [] })).toBe(emptyHistory)
  })

  it('drops oldest beyond limit', () => {
    let h = emptyHistory
    for (let i = 0; i < HISTORY_LIMIT + 5; i++) h = record(h, cellEdit)
    expect(h.past).toHaveLength(HISTORY_LIMIT)
  })
})
