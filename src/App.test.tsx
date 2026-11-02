import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { useProjects } from './hooks/useProjects'
import type { Project } from './types/project'

vi.mock('./hooks/useProjects', () => ({ useProjects: vi.fn() }))

const project: Project = {
  id: 'p1',
  title: 'Projet existant',
  status: 'active',
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
}

const mockedUseProjects = vi.mocked(useProjects)

const setup = (overrides: Partial<ReturnType<typeof useProjects>> = {}) => {
  const addProject = vi.fn().mockResolvedValue(project)
  const removeProject = vi.fn().mockResolvedValue(undefined)
  mockedUseProjects.mockReturnValue({
    projects: [project],
    loading: false,
    error: null,
    refresh: vi.fn(),
    addProject,
    removeProject,
    ...overrides,
  })
  return { addProject, removeProject }
}

describe('App', () => {
  beforeEach(() => {
    mockedUseProjects.mockReset()
  })

  it('renders the header and the projects', () => {
    setup()
    render(<App />)

    expect(screen.getByRole('heading', { name: 'Ingeco Workspace' })).toBeInTheDocument()
    expect(screen.getByText('Projet existant')).toBeInTheDocument()
    expect(screen.queryByText(/Erreur API/)).not.toBeInTheDocument()
  })

  it('displays the API error when present', () => {
    setup({ error: 'Boom' })
    render(<App />)

    expect(screen.getByText(/Erreur API/)).toBeInTheDocument()
    expect(screen.getByText(/Boom/)).toBeInTheDocument()
  })

  it('adds a project through the form', async () => {
    const { addProject } = setup()
    const user = userEvent.setup()
    render(<App />)

    await user.type(screen.getByPlaceholderText('Ex: Refonte Dashboard'), 'Nouveau')
    await user.click(screen.getByRole('button', { name: 'Créer le projet' }))

    await waitFor(() =>
      expect(addProject).toHaveBeenCalledWith({
        title: 'Nouveau',
        description: '',
        status: 'active',
      }),
    )
  })

  it('removes a project through the list', async () => {
    const { removeProject } = setup()
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: 'Supprimer' }))

    expect(removeProject).toHaveBeenCalledWith('p1')
  })
})
