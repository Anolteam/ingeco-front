import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { locationService } from '../services/locationService'
import type { LocationPoint } from '../types/location'
import { useLocations } from './useLocations'

vi.mock('../services/locationService', () => ({
  locationService: {
    getAll: vi.fn(),
    getById: vi.fn(),
  },
  getLocations: vi.fn(),
  getLocation: vi.fn(),
}))

const makeLocation = (id: string, category: LocationPoint['category'] = 'hub_jeunesse'): LocationPoint => ({
  id,
  name: `Location ${id}`,
  category,
  address: `${id} rue Test`,
  latitude: 48.85 + Number(id) * 0.01,
  longitude: 2.35 + Number(id) * 0.01,
  description: `Description ${id}`,
})

const service = vi.mocked(locationService)

describe('useLocations', () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })

  it('exposes initial loading state on mount', async () => {
    service.getAll.mockResolvedValue([makeLocation('1')])

    const { result } = renderHook(() => useLocations())

    expect(result.current.loading).toBe(true)
    expect(result.current.locations).toEqual([])
    expect(result.current.error).toBeNull()
    expect(result.current.selectedLocation).toBeNull()
    expect(result.current.selectedCategory).toBe('')

    await waitFor(() => expect(result.current.loading).toBe(false))
  })

  it('loads locations successfully on mount', async () => {
    const mockLocations = [makeLocation('1'), makeLocation('2')]
    service.getAll.mockResolvedValue(mockLocations)

    const { result } = renderHook(() => useLocations())

    await waitFor(() => expect(result.current.loading).toBe(false))
    expect(result.current.locations).toEqual(mockLocations)
    expect(result.current.error).toBeNull()
    expect(service.getAll).toHaveBeenCalledWith('')
  })

  it('exposes error message when fetching locations rejects', async () => {
    service.getAll.mockRejectedValue(new Error('Network error'))

    const { result } = renderHook(() => useLocations())

    await waitFor(() => expect(result.current.loading).toBe(false))
    expect(result.current.error).toBe('Network error')
    expect(result.current.locations).toEqual([])
  })

  it('uses default error message for non-Error rejections', async () => {
    service.getAll.mockRejectedValue('server error')

    const { result } = renderHook(() => useLocations())

    await waitFor(() => expect(result.current.loading).toBe(false))
    expect(result.current.error).toBe('Failed to fetch locations')
  })

  it('selecting a category updates selectedCategory and re-fetches locations filtered by that category', async () => {
    service.getAll
      .mockResolvedValueOnce([makeLocation('1'), makeLocation('2', 'espace_numerique')])
      .mockResolvedValueOnce([makeLocation('2', 'espace_numerique')])

    const { result } = renderHook(() => useLocations())

    await waitFor(() => expect(result.current.loading).toBe(false))
    expect(result.current.locations).toHaveLength(2)

    await act(async () => {
      result.current.setSelectedCategory('espace_numerique')
    })

    await waitFor(() => {
      expect(result.current.selectedCategory).toBe('espace_numerique')
      expect(result.current.locations).toEqual([makeLocation('2', 'espace_numerique')])
    })

    expect(service.getAll).toHaveBeenLastCalledWith('espace_numerique')
  })

  it('selecting a location updates selectedLocation', async () => {
    service.getAll.mockResolvedValue([makeLocation('1')])

    const { result } = renderHook(() => useLocations())
    await waitFor(() => expect(result.current.loading).toBe(false))

    const loc = makeLocation('1')
    act(() => {
      result.current.setSelectedLocation(loc)
    })

    expect(result.current.selectedLocation).toEqual(loc)

    act(() => {
      result.current.setSelectedLocation(null)
    })

    expect(result.current.selectedLocation).toBeNull()
  })

  it('reload() triggers a re-fetch', async () => {
    service.getAll
      .mockResolvedValueOnce([makeLocation('1')])
      .mockResolvedValueOnce([makeLocation('1'), makeLocation('2')])

    const { result } = renderHook(() => useLocations())
    await waitFor(() => expect(result.current.loading).toBe(false))
    expect(result.current.locations).toHaveLength(1)

    await act(async () => {
      await result.current.reload()
    })

    expect(result.current.locations).toHaveLength(2)
    expect(service.getAll).toHaveBeenCalledTimes(2)
  })
})
