import { renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useEditor } from '../../state/editorStore'
import { saveProject, setLastOpenId } from '../../storage/projectsDb'
import { useAutosave, useSaveStatus } from './useAutosave'

vi.mock('../../storage/projectsDb', () => ({
  saveProject: vi.fn(() => Promise.resolve()),
  setLastOpenId: vi.fn(),
}))

const s = () => useEditor.getState()

describe('useAutosave', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.mocked(saveProject).mockClear()
    vi.mocked(setLastOpenId).mockClear()
    useEditor.setState(useEditor.getInitialState())
    useSaveStatus.setState({ status: 'idle' })
  })
  afterEach(() => vi.useRealTimers())

  it('debounces saves after changes', async () => {
    renderHook(() => useAutosave())
    s().newProject({ name: 'x', width: 3, height: 3 })
    s().fillAt(0, 0)
    expect(useSaveStatus.getState().status).toBe('saving')

    await vi.advanceTimersByTimeAsync(399)
    expect(saveProject).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1)
    expect(saveProject).toHaveBeenCalledTimes(1)
    expect(saveProject).toHaveBeenCalledWith(s().pattern)
    expect(setLastOpenId).toHaveBeenCalledWith(s().pattern!.id)
    expect(useSaveStatus.getState().status).toBe('saved')
  })

  it('waits for a stroke to end', async () => {
    renderHook(() => useAutosave())
    s().newProject({ name: 'x', width: 3, height: 3 })
    await vi.advanceTimersByTimeAsync(400)
    vi.mocked(saveProject).mockClear()

    s().beginStroke(0, 0)
    s().moveStroke(2, 0)
    await vi.advanceTimersByTimeAsync(1000)
    expect(saveProject).not.toHaveBeenCalled()

    s().endStroke()
    await vi.advanceTimersByTimeAsync(400)
    expect(saveProject).toHaveBeenCalledTimes(1)
    expect(vi.mocked(saveProject).mock.calls[0][0].cells[2]).toBe(1)
  })

  it('flushes on beforeunload and on unmount', () => {
    const { unmount } = renderHook(() => useAutosave())
    s().newProject({ name: 'x', width: 3, height: 3 })
    window.dispatchEvent(new Event('beforeunload'))
    expect(saveProject).toHaveBeenCalledTimes(1)

    s().fillAt(0, 0)
    unmount()
    expect(saveProject).toHaveBeenCalledTimes(2)
    expect(saveProject).toHaveBeenLastCalledWith(s().pattern)
  })

  it('saves the previous pattern right away when another opens', () => {
    renderHook(() => useAutosave())
    s().newProject({ name: 'a', width: 3, height: 3 })
    const first = s().pattern
    s().newProject({ name: 'b', width: 3, height: 3 })
    expect(saveProject).toHaveBeenCalledWith(first)
  })

  it('drops a pending save when the pattern is closed', async () => {
    renderHook(() => useAutosave())
    s().newProject({ name: 'x', width: 3, height: 3 })
    s().closePattern()
    await vi.advanceTimersByTimeAsync(1000)
    expect(saveProject).not.toHaveBeenCalled()
    expect(useSaveStatus.getState().status).toBe('idle')
  })

  it('reports errors', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.mocked(saveProject).mockRejectedValueOnce(new Error('quota'))
    renderHook(() => useAutosave())
    s().newProject({ name: 'x', width: 3, height: 3 })
    await vi.advanceTimersByTimeAsync(400)
    expect(useSaveStatus.getState().status).toBe('error')
  })
})
