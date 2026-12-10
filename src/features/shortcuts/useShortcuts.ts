import { useEffect } from 'react'
import { useEditor, type Tool } from '../../state/editorStore'

const TOOL_KEYS: Record<string, Tool> = { b: 'pencil', e: 'eraser', g: 'fill' }

export function useShortcuts() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      const s = useEditor.getState()
      const key = e.key.toLowerCase()

      if (e.ctrlKey || e.metaKey) {
        if (key === 'z' && !e.shiftKey) s.undo()
        else if (key === 'y' || (key === 'z' && e.shiftKey)) s.redo()
        else return
        e.preventDefault()
        return
      }
      if (e.altKey) return
      if (TOOL_KEYS[key]) s.setTool(TOOL_KEYS[key])
      else if (/^[1-9]$/.test(key)) s.selectColor(Number(key) - 1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
}
