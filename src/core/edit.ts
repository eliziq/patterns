import type { Pattern } from './pattern'

export type CellChange = { i: number; from: number; to: number }

/** One undoable step. */
export type Edit =
  { kind: 'cells'; changes: CellChange[] } | { kind: 'palette'; from: string[]; to: string[] }

/** dir 1 = apply, -1 = revert */
export function applyEdit(p: Pattern, edit: Edit, dir: 1 | -1): Pattern {
  if (edit.kind === 'palette') {
    return { ...p, palette: dir === 1 ? edit.to : edit.from, updatedAt: Date.now() }
  }
  const cells = p.cells.slice()
  for (const c of edit.changes) cells[c.i] = dir === 1 ? c.to : c.from
  return { ...p, cells, updatedAt: Date.now() }
}
