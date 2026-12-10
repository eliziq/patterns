import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPattern, type Pattern } from '../../core/pattern'
import { useEditor } from '../../state/editorStore'
import { readPatternFile } from '../../storage/fileIO'
import { ImportError } from '../../storage/format'
import { deleteProject, listProjects, saveProject, setLastOpenId } from '../../storage/projectsDb'
import { formatDate } from './formatDate'
import { ProjectsDialog } from './ProjectsDialog'

vi.mock('../../storage/projectsDb', () => ({
  listProjects: vi.fn(),
  saveProject: vi.fn(() => Promise.resolve()),
  deleteProject: vi.fn(() => Promise.resolve()),
  setLastOpenId: vi.fn(),
}))
vi.mock('../../storage/fileIO', () => ({ readPatternFile: vi.fn() }))
vi.mock('../../storage/format', () => ({ ImportError: class ImportError extends Error {} }))

const s = () => useEditor.getState()
let hat: Pattern
let scarf: Pattern

function setup(props: Partial<Parameters<typeof ProjectsDialog>[0]> = {}) {
  const onNew = vi.fn()
  const onOpened = vi.fn()
  render(<ProjectsDialog onNew={onNew} onOpened={onOpened} {...props} />)
  return { onNew, onOpened, user: userEvent.setup() }
}

describe('ProjectsDialog', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    // jsdom has no canvas, silence its warning
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
    useEditor.setState(useEditor.getInitialState())
    hat = createPattern({ name: 'Hat', width: 30, height: 20 })
    scarf = createPattern({ name: 'Scarf', width: 10, height: 80 })
    vi.mocked(listProjects).mockResolvedValue([hat, scarf])
  })

  it('lists projects with thumbnail, size and date', async () => {
    setup()
    expect(await screen.findByText('Hat')).toBeInTheDocument()
    expect(screen.getByText('Scarf')).toBeInTheDocument()
    expect(screen.getByText(/30 × 20/)).toBeInTheDocument()
    expect(screen.getAllByText(/just now/)).toHaveLength(2)
    expect(screen.getAllByTestId('pattern-thumb')).toHaveLength(2)
  })

  it('shows an empty state', async () => {
    vi.mocked(listProjects).mockResolvedValue([])
    setup()
    expect(await screen.findByText(/No saved projects/)).toBeInTheDocument()
  })

  it('opens a project', async () => {
    const { onOpened, user } = setup()
    await screen.findByText('Hat')
    await user.click(screen.getAllByRole('button', { name: 'Open' })[1])
    expect(s().pattern).toBe(scarf)
    expect(onOpened).toHaveBeenCalled()
  })

  it('renames a project that is not open', async () => {
    const { user } = setup()
    await screen.findByText('Hat')
    await user.click(screen.getByRole('button', { name: 'Rename Hat' }))
    const input = screen.getByLabelText('Project name')
    await user.clear(input)
    await user.type(input, 'Beanie{Enter}')
    await waitFor(() => expect(saveProject).toHaveBeenCalled())
    expect(vi.mocked(saveProject).mock.calls[0][0]).toMatchObject({ id: hat.id, name: 'Beanie' })
    expect(listProjects).toHaveBeenCalledTimes(2)
  })

  it('renames the open project in the store too', async () => {
    s().openPattern(hat)
    const { user } = setup()
    await screen.findByText('Hat')
    await user.click(screen.getByRole('button', { name: 'Rename Hat' }))
    await user.clear(screen.getByLabelText('Project name'))
    await user.type(screen.getByLabelText('Project name'), 'Toque{Enter}')
    await waitFor(() => expect(saveProject).toHaveBeenCalled())
    expect(s().pattern!.name).toBe('Toque')
    expect(saveProject).toHaveBeenCalledWith(s().pattern)
  })

  it('escape cancels rename', async () => {
    const { user } = setup()
    await screen.findByText('Hat')
    await user.click(screen.getByRole('button', { name: 'Rename Hat' }))
    await user.type(screen.getByLabelText('Project name'), 'x{Escape}')
    expect(screen.queryByLabelText('Project name')).toBeNull()
    expect(saveProject).not.toHaveBeenCalled()
  })

  it('deletes after confirm and closes the open project', async () => {
    s().openPattern(hat)
    const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true)
    const { user } = setup()
    await screen.findByText('Hat')

    await user.click(screen.getByRole('button', { name: 'Delete Hat' }))
    expect(deleteProject).not.toHaveBeenCalled()
    expect(s().pattern).toBe(hat)

    await user.click(screen.getByRole('button', { name: 'Delete Hat' }))
    await waitFor(() => expect(deleteProject).toHaveBeenCalledWith(hat.id))
    expect(s().pattern).toBeNull()
    expect(setLastOpenId).toHaveBeenCalledWith(null)
    confirm.mockRestore()
  })

  it('imports a file and opens it', async () => {
    const imported = createPattern({ name: 'Imported', width: 5, height: 5 })
    vi.mocked(readPatternFile).mockResolvedValue(imported)
    const { onOpened, user } = setup()
    const file = new File(['{}'], 'p.json', { type: 'application/json' })
    await user.upload(screen.getByTestId('import-input'), file)
    await waitFor(() => expect(onOpened).toHaveBeenCalled())
    expect(readPatternFile).toHaveBeenCalledWith(file)
    expect(saveProject).toHaveBeenCalledWith(imported)
    expect(s().pattern).toBe(imported)
  })

  it('shows import errors inline', async () => {
    vi.mocked(readPatternFile).mockRejectedValue(new ImportError('Not a pattern file'))
    const { onOpened, user } = setup()
    await user.upload(screen.getByTestId('import-input'), new File(['x'], 'p.json'))
    expect(await screen.findByRole('alert')).toHaveTextContent('Not a pattern file')
    expect(onOpened).not.toHaveBeenCalled()
  })

  it('header buttons call back', async () => {
    const onClose = vi.fn()
    const { onNew, user } = setup({ onClose })
    await user.click(screen.getByRole('button', { name: /New pattern/ }))
    expect(onNew).toHaveBeenCalled()
    await user.click(screen.getByRole('button', { name: 'Close' }))
    expect(onClose).toHaveBeenCalled()
  })
})

describe('formatDate', () => {
  const now = new Date(2026, 5, 15, 12).getTime()
  it('is relative for recent dates', () => {
    expect(formatDate(now - 5_000, now)).toBe('just now')
    expect(formatDate(now - 5 * 60_000, now)).toBe('5 min ago')
    expect(formatDate(now - 3 * 3_600_000, now)).toBe('3 h ago')
    expect(formatDate(now - 30 * 3_600_000, now)).toBe('yesterday')
  })
  it('shows the year only for other years', () => {
    expect(formatDate(new Date(2026, 0, 3).getTime(), now)).not.toMatch(/2026/)
    expect(formatDate(new Date(2024, 0, 3).getTime(), now)).toMatch(/2024/)
  })
})
