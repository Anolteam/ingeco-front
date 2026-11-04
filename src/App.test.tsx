import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { useProjects } from './hooks/useProjects'
import { useLocations } from './hooks/useLocations'
import type { Project } from './types/project'
import type { LocationPoint } from './types/location'

vi.mock('./hooks/useProjects', () => ({ useProjects: vi.fn() }))
vi.mock('./hooks/useLocations', () => ({ useLocations: vi.fn() }))

const project: Project = {
  id: 'p1',
  title: 'Projet existant',
  status: 'active',
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
}

const locationPoint: LocationPoint = {
  id: 'loc-1',
  name: 'Hub Digital Pantin',
  category: 'hub_jeunesse',
  address: '12 Rue de Pantin, 93500 Pantin',
  city: 'Pantin',
  latitude: 48.8966,
  longitude: 2.4012,
  description: 'Hub dédié aux formations numériques pour les jeunes.',
}

const mockedUseProjects = vi.mocked(useProjects)
const mockedUseLocations = vi.mocked(useLocations)

const setup = (
  projectOverrides: Partial<ReturnType<typeof useProjects>> = {},
  locationOverrides: Partial<ReturnType<typeof useLocations>> = {},
) => {
  const addProject = vi.fn().mockResolvedValue(project)
  const removeProject = vi.fn().mockResolvedValue(undefined)
  const refreshProjects = vi.fn()

  mockedUseProjects.mockReturnValue({
    projects: [project],
    loading: false,
    error: null,
    refresh: refreshProjects,
    addProject,
    removeProject,
    ...projectOverrides,
  })

  const setSelectedLocation = vi.fn()
  const setSelectedCategory = vi.fn()
  const reloadLocations = vi.fn()

  mockedUseLocations.mockReturnValue({
    locations: [locationPoint],
    loading: false,
    error: null,
    selectedLocation: null,
    setSelectedLocation,
    selectedCategory: '',
    setSelectedCategory,
    reload: reloadLocations,
    ...locationOverrides,
  })

  return {
    addProject,
    removeProject,
    refreshProjects,
    setSelectedLocation,
    setSelectedCategory,
    reloadLocations,
  }
}

describe('App', () => {
  beforeEach(() => {
    mockedUseProjects.mockReset()
    mockedUseLocations.mockReset()
  })

  it('renders the header and navigation tabs with default projects view', () => {
    setup()
    render(<App />)

    expect(screen.getByRole('heading', { name: 'Ingeco Workspace' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: /projets/i })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: /carte territoire/i })).toBeInTheDocument()
    expect(screen.getByText('Projet existant')).toBeInTheDocument()
    expect(screen.queryByText(/Erreur API/)).not.toBeInTheDocument()
    expect(screen.queryByTestId('dark-map-container')).not.toBeInTheDocument()
  })

  it('displays API error when project error is present', () => {
    setup({ error: 'Projets indisponibles' })
    render(<App />)

    expect(screen.getByText(/Erreur API/)).toBeInTheDocument()
    expect(screen.getByText(/Projets indisponibles/)).toBeInTheDocument()
  })

  it('adds a project through the form in projects tab', async () => {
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

  it('removes a project through the list in projects tab', async () => {
    const { removeProject } = setup()
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: 'Supprimer' }))

    expect(removeProject).toHaveBeenCalledWith('p1')
  })

  it('switches to the Carte Territoire tab and displays the map view with OpenStreetMap badge', async () => {
    setup()
    const user = userEvent.setup()
    render(<App />)

    const mapTab = screen.getByRole('tab', { name: /carte territoire/i })
    await user.click(mapTab)

    expect(screen.getByText(/Guichet numérique & hubs territoriaux de Seine-Saint-Denis/i)).toBeInTheDocument()
    expect(screen.getByText(/OpenStreetMap Active/i)).toBeInTheDocument()
    expect(screen.getByTestId('dark-map-container')).toBeInTheDocument()
    expect(screen.getByText('Hub Digital Pantin')).toBeInTheDocument()
  })

  it('switches back to Projects tab from Carte Territoire', async () => {
    setup()
    const user = userEvent.setup()
    render(<App />)

    const mapTab = screen.getByRole('tab', { name: /carte territoire/i })
    await user.click(mapTab)
    expect(screen.getByTestId('dark-map-container')).toBeInTheDocument()

    const projectsTab = screen.getByRole('tab', { name: /projets/i })
    await user.click(projectsTab)

    expect(screen.getByText('Projets enregistrés')).toBeInTheDocument()
    expect(screen.queryByTestId('dark-map-container')).not.toBeInTheDocument()
  })

  it('displays location error banner when location loading fails in map view', async () => {
    setup({}, { error: 'Erreur réseau géolocalisation' })
    const user = userEvent.setup()
    render(<App />)

    const mapTab = screen.getByRole('tab', { name: /carte territoire/i })
    await user.click(mapTab)

    expect(screen.getByText(/Erreur API/)).toBeInTheDocument()
    expect(screen.getByText(/Erreur réseau géolocalisation/)).toBeInTheDocument()
  })

  it('triggers reload when clicking the reload control in map view', async () => {
    const { reloadLocations } = setup()
    const user = userEvent.setup()
    render(<App />)

    const mapTab = screen.getByRole('tab', { name: /carte territoire/i })
    await user.click(mapTab)

    const reloadButton = screen.getByRole('button', { name: /actualiser/i })
    await user.click(reloadButton)

    expect(reloadLocations).toHaveBeenCalledTimes(1)
  })
})
