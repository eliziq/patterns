import { renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPattern } from '../../core/pattern'
import { useEditor } from '../../state/editorStore'
import { getLastOpenId, listProjects, loadProject } from '../../storage/projectsDb'
import { useRestore } from './useRestore'

vi.mock('../../storage/projectsDb', () => ({
  getLastOpenId: vi.fn(),
  loadProject: vi.fn(),
  listProjects: vi.fn(),
}))

const saved = createPattern({ name: 'Saved', width: 4, height: 4 })

describe('useRestore', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    useEditor.setState(useEditor.getInitialState())
  })

  it('opens the last project', async () => {
    vi.mocked(getLastOpenId).mockReturnValue(saved.id)
    vi.mocked(loadProject).mockResolvedValue(saved)
    const { result } = renderHook(() => useRestore())
    expect(result.current.ready).toBe(false)
    await waitFor(() => expect(result.current.ready).toBe(true))
    expect(useEditor.getState().pattern).toBe(saved)
    expect(result.current.hasSaved).toBe(true)
  })

  it('reports saved projects when the last one is gone', async () => {
    vi.mocked(getLastOpenId).mockReturnValue('missing')
    vi.mocked(loadProject).mockResolvedValue(undefined)
    vi.mocked(listProjects).mockResolvedValue([saved])
    const { result } = renderHook(() => useRestore())
    await waitFor(() => expect(result.current).toEqual({ ready: true, hasSaved: true }))
    expect(useEditor.getState().pattern).toBeNull()
  })

  it('is ready with nothing saved, also when storage fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.mocked(getLastOpenId).mockImplementation(() => {
      throw new Error('no storage')
    })
    const { result } = renderHook(() => useRestore())
    await waitFor(() => expect(result.current).toEqual({ ready: true, hasSaved: false }))
  })
})
