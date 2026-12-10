import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { MAX_COLORS } from '../../core/pattern'
import { useEditor } from '../../state/editorStore'
import { Sidebar } from './Sidebar'

const s = () => useEditor.getState()

describe('Sidebar', () => {
  beforeEach(() => {
    useEditor.setState(useEditor.getInitialState())
    s().newProject({ name: 'x', width: 5, height: 5 })
  })

  it('switches tools', async () => {
    render(<Sidebar />)
    await userEvent.setup().click(screen.getByRole('button', { name: /Fill/ }))
    expect(s().tool).toBe('fill')
    expect(screen.getByRole('button', { name: /Fill/ })).toHaveAttribute('aria-pressed', 'true')
  })

  it('selects a color', async () => {
    render(<Sidebar />)
    await userEvent.setup().click(screen.getByRole('button', { name: 'Color 1' }))
    expect(s().color).toBe(0)
  })

  it('adds colors up to the max', async () => {
    render(<Sidebar />)
    const user = userEvent.setup()
    const add = screen.getByRole('button', { name: 'Add color' })
    for (let i = 2; i < MAX_COLORS; i++) await user.click(add)
    expect(s().pattern!.palette).toHaveLength(MAX_COLORS)
    expect(new Set(s().pattern!.palette).size).toBe(MAX_COLORS)
    expect(add).toBeDisabled()
  })
})
