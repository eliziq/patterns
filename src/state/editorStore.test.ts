import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPattern, getCell } from '../core/pattern'
import { useEditor } from './editorStore'

const s = () => useEditor.getState()
const cell = (x: number, y: number) => getCell(s().pattern!, x, y)

describe('editorStore', () => {
  beforeEach(() => {
    useEditor.setState(useEditor.getInitialState())
  })

  it('starts without a project', () => {
    expect(s().pattern).toBeNull()
  })

  it('creates a project and resets view', () => {
    s().setView({ scale: 10, offsetX: 0, offsetY: 0 })
    s().newProject({ name: 'Scarf', width: 20, height: 10 })
    expect(s().pattern?.name).toBe('Scarf')
    expect(s().view).toBeNull()
    expect(s().color).toBe(1)
  })

  it('opens a pattern and resets editor state', () => {
    s().newProject({ name: 'a', width: 3, height: 3 })
    s().fillAt(0, 0)
    s().addColor('#ff0000')
    s().setView({ scale: 10, offsetX: 0, offsetY: 0 })
    s().setHover({ x: 1, y: 1 })
    s().beginStroke(0, 0)

    const p = createPattern({ name: 'b', width: 4, height: 2 })
    s().openPattern(p)
    expect(s().pattern).toBe(p)
    expect(s().view).toBeNull()
    expect(s().hover).toBeNull()
    expect(s().stroke).toBeNull()
    expect(s().colorEditFrom).toBeNull()
    expect(s().history.past).toHaveLength(0)
    expect(s().color).toBe(1)
  })

  it('clamps color for a one color palette', () => {
    s().openPattern({ ...createPattern({ name: 'c', width: 2, height: 2 }), palette: ['#fff'] })
    expect(s().color).toBe(0)
  })

  it('closes the pattern', () => {
    s().newProject({ name: 'a', width: 3, height: 3 })
    s().closePattern()
    expect(s().pattern).toBeNull()
  })

  it('renames without an undo step', () => {
    s().newProject({ name: 'a', width: 3, height: 3 })
    const before = s().pattern!.updatedAt
    vi.spyOn(Date, 'now').mockReturnValue(before + 1000)
    s().renamePattern('  Mittens ')
    expect(s().pattern!.name).toBe('Mittens')
    expect(s().pattern!.updatedAt).toBe(before + 1000)
    expect(s().history.past).toHaveLength(0)
    s().renamePattern('   ')
    expect(s().pattern!.name).toBe('Untitled')
    vi.restoreAllMocks()
  })

  it('tracks hovered cell', () => {
    s().setHover({ x: 1, y: 2 })
    expect(s().hover).toEqual({ x: 1, y: 2 })
  })

  describe('with a project', () => {
    beforeEach(() => s().newProject({ name: 'x', width: 5, height: 5 }))

    it('pencil stroke paints selected color as one undo step', () => {
      s().beginStroke(0, 0)
      s().moveStroke(3, 0)
      s().endStroke()
      expect(cell(3, 0)).toBe(1)
      expect(s().history.past).toHaveLength(1)

      s().undo()
      expect(cell(0, 0)).toBe(0)
      expect(cell(3, 0)).toBe(0)
      s().redo()
      expect(cell(3, 0)).toBe(1)
    })

    it('eraser and erase flag paint background', () => {
      s().beginStroke(0, 0)
      s().endStroke()
      s().setTool('eraser')
      s().beginStroke(0, 0)
      s().endStroke()
      expect(cell(0, 0)).toBe(0)

      s().setTool('pencil')
      s().beginStroke(1, 1)
      s().endStroke()
      s().beginStroke(1, 1, true)
      s().endStroke()
      expect(cell(1, 1)).toBe(0)
    })

    it('fill is undoable', () => {
      s().fillAt(2, 2)
      expect([...s().pattern!.cells].every((c) => c === 1)).toBe(true)
      s().undo()
      expect([...s().pattern!.cells].every((c) => c === 0)).toBe(true)
    })

    it('adds a color, selects it, and undo removes it', () => {
      s().addColor('#ff0000')
      expect(s().pattern!.palette).toHaveLength(3)
      expect(s().color).toBe(2)
      s().undo()
      expect(s().pattern!.palette).toHaveLength(2)
      expect(s().color).toBe(1)
    })

    it('color preview commits as one undo step', () => {
      const original = s().pattern!.palette[1]
      s().previewColor(1, '#111111')
      s().previewColor(1, '#222222')
      expect(s().history.past).toHaveLength(0)
      s().commitColor()
      expect(s().pattern!.palette[1]).toBe('#222222')
      expect(s().history.past).toHaveLength(1)
      s().undo()
      expect(s().pattern!.palette[1]).toBe(original)
    })

    it('ignores invalid color selection', () => {
      s().selectColor(4)
      expect(s().color).toBe(1)
    })
  })
})
