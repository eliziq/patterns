import { create } from 'zustand'
import { applyEdit, type Edit } from '../core/edit'
import { emptyHistory, record, redo, undo, type History } from '../core/history'
import { addColor, setColor } from '../core/palette'
import { createPattern, type NewPatternInput, type Pattern } from '../core/pattern'
import { floodFill } from '../core/tools/fill'
import { extendStroke, startStroke, strokeEdit, type Stroke } from '../core/tools/stroke'
import type { View } from '../core/viewport'

export type Tool = 'pencil' | 'eraser' | 'fill'
type Cell = { x: number; y: number }

type EditorState = {
  pattern: Pattern | null
  /** null = fit to screen on next render */
  view: View | null
  hover: Cell | null
  tool: Tool
  /** selected palette index */
  color: number
  history: History
  stroke: Stroke | null
  /** palette before a color picker session */
  colorEditFrom: string[] | null

  newProject: (input: NewPatternInput) => void
  openPattern: (p: Pattern) => void
  /** back to the start screen, e.g. after deleting the open project */
  closePattern: () => void
  renamePattern: (name: string) => void
  setView: (view: View | null) => void
  setHover: (cell: Cell | null) => void
  setTool: (tool: Tool) => void
  selectColor: (index: number) => void
  beginStroke: (x: number, y: number, erase?: boolean) => void
  moveStroke: (x: number, y: number) => void
  endStroke: () => void
  fillAt: (x: number, y: number, erase?: boolean) => void
  addColor: (hex: string) => void
  previewColor: (index: number, hex: string) => void
  commitColor: () => void
  undo: () => void
  redo: () => void
}

export const useEditor = create<EditorState>()((set, get) => {
  /** apply an edit and record it */
  const commit = (edit: Edit) => {
    const { pattern, history } = get()
    if (!pattern) return
    set({ pattern: applyEdit(pattern, edit, 1), history: record(history, edit) })
  }

  /** keep selected color valid after palette shrinks */
  const clampColor = (p: Pattern, color: number) => Math.min(color, p.palette.length - 1)

  const paintValue = (erase?: boolean) => {
    const { tool, color } = get()
    return erase || tool === 'eraser' ? 0 : color
  }

  const step = (fn: typeof undo) => {
    get().commitColor()
    const { pattern, history, stroke, color } = get()
    if (!pattern || stroke) return
    const result = fn(history, pattern)
    if (result) set({ ...result, color: clampColor(result.pattern, color) })
  }

  return {
    pattern: null,
    view: null,
    hover: null,
    tool: 'pencil',
    color: 1,
    history: emptyHistory,
    stroke: null,
    colorEditFrom: null,

    newProject: (input) => get().openPattern(createPattern(input)),
    openPattern: (pattern) =>
      set({
        pattern,
        view: null,
        hover: null,
        color: Math.min(1, pattern.palette.length - 1),
        history: emptyHistory,
        stroke: null,
        colorEditFrom: null,
      }),
    closePattern: () =>
      set({
        pattern: null,
        view: null,
        hover: null,
        history: emptyHistory,
        stroke: null,
        colorEditFrom: null,
      }),
    renamePattern: (name) => {
      const { pattern } = get()
      if (!pattern) return
      set({ pattern: { ...pattern, name: name.trim() || 'Untitled', updatedAt: Date.now() } })
    },
    setView: (view) => set({ view }),
    setHover: (hover) => set({ hover }),
    setTool: (tool) => set({ tool }),
    selectColor: (index) => {
      const { pattern } = get()
      if (pattern && index >= 0 && index < pattern.palette.length) set({ color: index })
    },

    beginStroke: (x, y, erase) => {
      const { pattern } = get()
      if (!pattern) return
      set(startStroke(pattern, x, y, paintValue(erase)))
    },
    moveStroke: (x, y) => {
      const { pattern, stroke } = get()
      if (pattern && stroke) set(extendStroke(pattern, stroke, x, y))
    },
    endStroke: () => {
      const { pattern, stroke, history } = get()
      if (!pattern || !stroke) return
      set({ stroke: null, history: record(history, strokeEdit(pattern, stroke)) })
    },
    fillAt: (x, y, erase) => {
      const { pattern } = get()
      if (!pattern) return
      commit({ kind: 'cells', changes: floodFill(pattern, x, y, paintValue(erase)) })
    },

    addColor: (hex) => {
      const { pattern } = get()
      const palette = pattern && addColor(pattern.palette, hex)
      if (!pattern || !palette) return
      commit({ kind: 'palette', from: pattern.palette, to: palette })
      set({ color: palette.length - 1 })
    },
    previewColor: (index, hex) => {
      const { pattern, colorEditFrom } = get()
      if (!pattern) return
      const palette = setColor(pattern.palette, index, hex)
      if (palette === pattern.palette) return
      set({
        pattern: { ...pattern, palette, updatedAt: Date.now() },
        colorEditFrom: colorEditFrom ?? pattern.palette,
      })
    },
    commitColor: () => {
      const { pattern, colorEditFrom, history } = get()
      if (!pattern || !colorEditFrom) return
      set({
        colorEditFrom: null,
        history: record(history, { kind: 'palette', from: colorEditFrom, to: pattern.palette }),
      })
    },

    undo: () => step(undo),
    redo: () => step(redo),
  }
})
