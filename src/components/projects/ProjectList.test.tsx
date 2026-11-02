import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { Project } from '../../types/project'
import { ProjectList } from './ProjectList'

const makeProject = (overrides: Partial<Project> = {}): Project => ({
  id: 'p1',
  title: 'Projet un',
  status: 'active',
  created_at: '2026-01-15T00:00:00Z',
  updated_at: '2026-01-15T00:00:00Z',
  ...overrides,
})

describe('ProjectList', () => {
  it('shows a spinner while loading', () => {
    const { container } = render(<ProjectList projects={[]} loading onDelete={vi.fn()} />)

    expect(container.querySelector('.animate-spin')).toBeInTheDocument()
  })

  it('shows an empty state when there are no projects', () => {
    render(<ProjectList projects={[]} loading={false} onDelete={vi.fn()} />)

    expect(screen.getByText(/Aucun projet trouvé/)).toBeInTheDocument()
  })

  it('renders each project with its status badge', () => {
    render(
      <ProjectList
        projects={[
          makeProject({ id: '1', title: 'Actif', status: 'active', description: 'Desc' }),
          makeProject({ id: '2', title: 'Attente', status: 'pending' }),
          makeProject({ id: '3', title: 'Fini', status: 'completed' }),
        ]}
        loading={false}
        onDelete={vi.fn()}
      />,
    )

    expect(screen.getByText('Actif', { selector: 'h4' })).toBeInTheDocument()
    expect(screen.getByText('Desc')).toBeInTheDocument()
    expect(screen.getByText('En attente')).toBeInTheDocument()
    expect(screen.getByText('Terminé')).toBeInTheDocument()
    expect(screen.getAllByText(/Créé le/)).toHaveLength(3)
  })

  it('calls onDelete with the project id', async () => {
    const onDelete = vi.fn().mockResolvedValue(undefined)
    const user = userEvent.setup()
    render(<ProjectList projects={[makeProject({ id: 'abc' })]} loading={false} onDelete={onDelete} />)

    await user.click(screen.getByRole('button', { name: 'Supprimer' }))

    expect(onDelete).toHaveBeenCalledWith('abc')
  })
})
