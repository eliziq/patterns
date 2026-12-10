import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { createPattern } from './core/pattern'
import { useEditor } from './state/editorStore'
import { getLastOpenId, listProjects, loadProject } from './storage/projectsDb'

vi.mock('./storage/projectsDb', () => ({
  getLastOpenId: vi.fn(),
  setLastOpenId: vi.fn(),
  loadProject: vi.fn(),
  listProjects: vi.fn(),
  saveProject: vi.fn(() => Promise.resolve()),
  deleteProject: vi.fn(() => Promise.resolve()),
}))
vi.mock('./storage/fileIO', () => ({ downloadPattern: vi.fn(), readPatternFile: vi.fn() }))

describe('App startup', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
    useEditor.setState(useEditor.getInitialState())
    vi.mocked(getLastOpenId).mockReturnValue(null)
  })

  it('shows the new dialog when nothing is saved, but not before the check', async () => {
    let resolve!: (v: never[]) => void
    vi.mocked(listProjects).mockReturnValue(new Promise((r) => (resolve = r)))
    render(<App />)
    expect(screen.queryByRole('dialog')).toBeNull()
    resolve([])
    expect(await screen.findByRole('heading', { name: 'New pattern' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Cancel' })).toBeNull()
  })

  it('shows the project list when projects exist', async () => {
    vi.mocked(listProjects).mockResolvedValue([createPattern({ name: 'Hat', width: 3, height: 3 })])
    render(<App />)
    expect(await screen.findByRole('heading', { name: 'Projects' })).toBeInTheDocument()
    expect(await screen.findByText('Hat')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Close' })).toBeNull()
    expect(screen.getByRole('button', { name: /Export/ })).toBeDisabled()
  })

  it('reopens the last project', async () => {
    const p = createPattern({ name: 'Scarf', width: 3, height: 3 })
    vi.mocked(getLastOpenId).mockReturnValue(p.id)
    vi.mocked(loadProject).mockResolvedValue(p)
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        disconnect() {}
      },
    )
    render(<App />)
    expect(await screen.findByText('Scarf')).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(screen.getByRole('button', { name: /Export/ })).toBeEnabled()
    vi.unstubAllGlobals()
  })
})
