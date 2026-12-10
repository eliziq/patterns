import { applyEdit, type Edit } from './edit'
import type { Pattern } from './pattern'

export type History = { past: Edit[]; future: Edit[] }

export const HISTORY_LIMIT = 200
export const emptyHistory: History = { past: [], future: [] }

export function record(h: History, edit: Edit): History {
  if (edit.kind === 'cells' && edit.changes.length === 0) return h
  return { past: [...h.past, edit].slice(-HISTORY_LIMIT), future: [] }
}

type Step = { history: History; pattern: Pattern }

export function undo(h: History, p: Pattern): Step | null {
  const edit = h.past.at(-1)
  if (!edit) return null
  return {
    history: { past: h.past.slice(0, -1), future: [edit, ...h.future] },
    pattern: applyEdit(p, edit, -1),
  }
}

export function redo(h: History, p: Pattern): Step | null {
  const [edit, ...rest] = h.future
  if (!edit) return null
  return {
    history: { past: [...h.past, edit], future: rest },
    pattern: applyEdit(p, edit, 1),
  }
}
