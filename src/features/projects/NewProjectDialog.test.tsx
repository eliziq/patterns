import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { NewProjectDialog } from './NewProjectDialog'

describe('NewProjectDialog', () => {
  it('submits name and size', async () => {
    const onCreate = vi.fn()
    render(<NewProjectDialog onCreate={onCreate} />)
    const user = userEvent.setup()

    await user.type(screen.getByLabelText('Name'), 'Hat')
    await user.clear(screen.getByLabelText('Width'))
    await user.type(screen.getByLabelText('Width'), '30')
    await user.clear(screen.getByLabelText('Height'))
    await user.type(screen.getByLabelText('Height'), '20')
    await user.click(screen.getByRole('button', { name: 'Create' }))

    expect(onCreate).toHaveBeenCalledWith({ name: 'Hat', width: 30, height: 20 })
  })

  it('shows error and blocks invalid size', async () => {
    const onCreate = vi.fn()
    render(<NewProjectDialog onCreate={onCreate} />)
    const user = userEvent.setup()

    await user.clear(screen.getByLabelText('Width'))
    await user.type(screen.getByLabelText('Width'), '150')
    await user.click(screen.getByRole('button', { name: 'Create' }))

    expect(screen.getByText(/between 1 and 100/)).toBeInTheDocument()
    expect(onCreate).not.toHaveBeenCalled()
  })

  it('shows cancel only when onCancel is given', async () => {
    const { rerender } = render(<NewProjectDialog onCreate={vi.fn()} />)
    expect(screen.queryByRole('button', { name: 'Cancel' })).toBeNull()

    const onCancel = vi.fn()
    rerender(<NewProjectDialog onCreate={vi.fn()} onCancel={onCancel} />)
    await userEvent.setup().click(screen.getByRole('button', { name: 'Cancel' }))
    expect(onCancel).toHaveBeenCalled()
  })
})
