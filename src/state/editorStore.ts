import { create } from 'zustand'
import { createPattern, type NewPatternInput, type Pattern } from '../core/pattern'
import type { View } from '../core/viewport'

type Cell = { x: number; y: number }

type EditorState = {
  pattern: Pattern | null
  /** null = fit to screen on next render */
  view: View | null
  hover: Cell | null
  newProject: (input: NewPatternInput) => void
  setView: (view: View | null) => void
  setHover: (cell: Cell | null) => void
}

export const useEditor = create<EditorState>()((set) => ({
  pattern: null,
  view: null,
  hover: null,
  newProject: (input) => set({ pattern: createPattern(input), view: null, hover: null }),
  setView: (view) => set({ view }),
  setHover: (hover) => set({ hover }),
}))
