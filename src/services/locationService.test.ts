import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as client from './apiClient'
import { getLocation, getLocations } from './locationService'
import type { LocationPoint } from '../types/location'

vi.mock('./apiClient', () => ({
  apiClient: vi.fn(),
  ApiClientError: class ApiClientError extends Error {
    status: number
    details?: unknown
    constructor(message: string, status: number, details?: unknown) {
      super(message)
      this.name = 'ApiClientError'
      this.status = status
      this.details = details
    }
  },
}))

describe('locationService', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('fetches all locations without category query parameter', async () => {
    const mockLocations: LocationPoint[] = [
      {
        id: 'loc-1',
        name: 'Saint-Denis Hub Jeunesse',
        category: 'hub_jeunesse',
        address: "2 Place de la Légion d'Honneur",
        latitude: 48.9356,
        longitude: 2.3539,
        description: 'Accueil et accompagnement des jeunes.',
      },
    ]
    const mockResponse = { success: true, data: mockLocations }
    vi.mocked(client.apiClient).mockResolvedValueOnce(mockResponse)

    const result = await getLocations()

    expect(client.apiClient).toHaveBeenCalledWith('/locations')
    expect(result).toEqual(mockLocations)
  })

  it('fetches locations with category query parameter', async () => {
    const mockLocations: LocationPoint[] = [
      {
        id: 'loc-1',
        name: 'Saint-Denis Hub Jeunesse',
        category: 'hub_jeunesse',
        address: "2 Place de la Légion d'Honneur",
        latitude: 48.9356,
        longitude: 2.3539,
        description: 'Accueil et accompagnement des jeunes.',
      },
    ]
    const mockResponse = { success: true, data: mockLocations }
    vi.mocked(client.apiClient).mockResolvedValueOnce(mockResponse)

    const result = await getLocations('hub_jeunesse')

    expect(client.apiClient).toHaveBeenCalledWith('/locations?category=hub_jeunesse')
    expect(result).toEqual(mockLocations)
  })

  it('fetches single location by id', async () => {
    const mockLocation: LocationPoint = {
      id: 'loc-1',
      name: 'Saint-Denis Hub Jeunesse',
      category: 'hub_jeunesse',
      address: "2 Place de la Légion d'Honneur",
      latitude: 48.9356,
      longitude: 2.3539,
      description: 'Accueil et accompagnement des jeunes.',
    }
    const mockResponse = { success: true, data: mockLocation }
    vi.mocked(client.apiClient).mockResolvedValueOnce(mockResponse)

    const result = await getLocation('loc-1')

    expect(client.apiClient).toHaveBeenCalledWith('/locations/loc-1')
    expect(result).toEqual(mockLocation)
  })

  it('propagates API error when apiClient throws an error', async () => {
    const apiError = new Error('Network error')
    vi.mocked(client.apiClient).mockRejectedValueOnce(apiError)

    await expect(getLocations()).rejects.toThrow('Network error')
    expect(client.apiClient).toHaveBeenCalledWith('/locations')
  })

  it('propagates API error when getLocation fails', async () => {
    const notFoundError = new Error('Location not found')
    vi.mocked(client.apiClient).mockRejectedValueOnce(notFoundError)

    await expect(getLocation('loc-unknown')).rejects.toThrow('Location not found')
    expect(client.apiClient).toHaveBeenCalledWith('/locations/loc-unknown')
  })
})
