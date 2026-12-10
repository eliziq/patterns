import { renderHook } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { useEditor } from '../../state/editorStore'
import { useShortcuts } from './useShortcuts'

const s = () => useEditor.getState()

describe('useShortcuts', () => {
  beforeEach(() => {
    useEditor.setState(useEditor.getInitialState())
    s().newProject({ name: 'x', width: 3, height: 3 })
  })

  it('switches tools and colors', async () => {
    renderHook(() => useShortcuts())
    const user = userEvent.setup()
    await user.keyboard('g')
    expect(s().tool).toBe('fill')
    await user.keyboard('e')
    expect(s().tool).toBe('eraser')
    await user.keyboard('b')
    expect(s().tool).toBe('pencil')
    await user.keyboard('1')
    expect(s().color).toBe(0)
  })

  it('undoes and redoes', async () => {
    renderHook(() => useShortcuts())
    const user = userEvent.setup()
    s().fillAt(0, 0)
    await user.keyboard('{Control>}z{/Control}')
    expect(s().pattern!.cells[0]).toBe(0)
    await user.keyboard('{Control>}y{/Control}')
    expect(s().pattern!.cells[0]).toBe(1)
    await user.keyboard('{Control>}z{/Control}')
    await user.keyboard('{Control>}{Shift>}Z{/Shift}{/Control}')
    expect(s().pattern!.cells[0]).toBe(1)
  })
})
