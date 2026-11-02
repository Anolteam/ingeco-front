import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ProjectForm } from './ProjectForm'

describe('ProjectForm', () => {
  it('submits the entered values and resets the form', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined)
    const user = userEvent.setup()
    render(<ProjectForm onSubmit={onSubmit} />)

    await user.type(screen.getByPlaceholderText('Ex: Refonte Dashboard'), 'Mon projet')
    await user.type(screen.getByPlaceholderText('Détails du projet...'), 'Une description')
    await user.selectOptions(screen.getByRole('combobox'), 'pending')
    await user.click(screen.getByRole('button', { name: 'Créer le projet' }))

    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith({
        title: 'Mon projet',
        description: 'Une description',
        status: 'pending',
      }),
    )
    await waitFor(() =>
      expect(screen.getByPlaceholderText('Ex: Refonte Dashboard')).toHaveValue(''),
    )
    expect(screen.getByPlaceholderText('Détails du projet...')).toHaveValue('')
    expect(screen.getByRole('combobox')).toHaveValue('active')
  })

  it('disables the submit button while the title is empty', () => {
    render(<ProjectForm onSubmit={vi.fn()} />)

    expect(screen.getByRole('button', { name: 'Créer le projet' })).toBeDisabled()
  })

  it('does not submit a blank title', () => {
    const onSubmit = vi.fn()
    const { container } = render(<ProjectForm onSubmit={onSubmit} />)

    fireEvent.change(screen.getByPlaceholderText('Ex: Refonte Dashboard'), {
      target: { value: '   ' },
    })
    fireEvent.submit(container.querySelector('form') as HTMLFormElement)

    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('shows a pending label while submitting', async () => {
    let resolveSubmit: () => void = () => {}
    const onSubmit = vi.fn().mockReturnValue(
      new Promise<void>((resolve) => {
        resolveSubmit = resolve
      }),
    )
    const user = userEvent.setup()
    render(<ProjectForm onSubmit={onSubmit} />)

    await user.type(screen.getByPlaceholderText('Ex: Refonte Dashboard'), 'Projet')
    await user.click(screen.getByRole('button', { name: 'Créer le projet' }))

    expect(await screen.findByRole('button', { name: 'Création...' })).toBeDisabled()

    resolveSubmit()
    expect(await screen.findByRole('button', { name: 'Créer le projet' })).toBeInTheDocument()
  })
})
