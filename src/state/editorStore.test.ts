import { beforeEach, describe, expect, it } from 'vitest'
import { useEditor } from './editorStore'

describe('editorStore', () => {
  beforeEach(() => useEditor.setState(useEditor.getInitialState()))

  it('starts without a project', () => {
    expect(useEditor.getState().pattern).toBeNull()
  })

  it('creates a project and resets view', () => {
    useEditor.getState().setView({ scale: 10, offsetX: 0, offsetY: 0 })
    useEditor.getState().newProject({ name: 'Scarf', width: 20, height: 10 })
    const { pattern, view } = useEditor.getState()
    expect(pattern?.name).toBe('Scarf')
    expect(pattern?.width).toBe(20)
    expect(view).toBeNull()
  })

  it('tracks hovered cell', () => {
    useEditor.getState().setHover({ x: 1, y: 2 })
    expect(useEditor.getState().hover).toEqual({ x: 1, y: 2 })
  })
})
