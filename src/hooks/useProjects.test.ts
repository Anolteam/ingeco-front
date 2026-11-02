import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { projectService } from '../services/projectService'
import type { Project } from '../types/project'
import { useProjects } from './useProjects'

vi.mock('../services/projectService', () => ({
  projectService: {
    getAll: vi.fn(),
    create: vi.fn(),
    delete: vi.fn(),
  },
}))

const makeProject = (id: string): Project => ({
  id,
  title: `Project ${id}`,
  status: 'active',
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
})

const service = vi.mocked(projectService)

describe('useProjects', () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })

  it('loads projects on mount', async () => {
    service.getAll.mockResolvedValue([makeProject('1')])

    const { result } = renderHook(() => useProjects())

    expect(result.current.loading).toBe(true)
    await waitFor(() => expect(result.current.loading).toBe(false))
    expect(result.current.projects).toEqual([makeProject('1')])
    expect(result.current.error).toBeNull()
  })

  it('exposes the error message when loading fails', async () => {
    service.getAll.mockRejectedValue(new Error('Network down'))

    const { result } = renderHook(() => useProjects())

    await waitFor(() => expect(result.current.loading).toBe(false))
    expect(result.current.error).toBe('Network down')
  })

  it('uses a default message when the loading error is not an Error', async () => {
    service.getAll.mockRejectedValue('nope')

    const { result } = renderHook(() => useProjects())

    await waitFor(() => expect(result.current.loading).toBe(false))
    expect(result.current.error).toBe('Failed to fetch projects')
  })

  it('refresh reloads the projects', async () => {
    service.getAll.mockResolvedValueOnce([]).mockResolvedValueOnce([makeProject('2')])

    const { result } = renderHook(() => useProjects())
    await waitFor(() => expect(result.current.loading).toBe(false))

    await act(async () => {
      await result.current.refresh()
    })

    expect(result.current.projects).toEqual([makeProject('2')])
  })

  it('addProject appends the created project', async () => {
    service.getAll.mockResolvedValue([makeProject('1')])
    service.create.mockResolvedValue(makeProject('2'))

    const { result } = renderHook(() => useProjects())
    await waitFor(() => expect(result.current.loading).toBe(false))

    await act(async () => {
      await result.current.addProject({ title: 'Project 2' })
    })

    expect(result.current.projects.map((p) => p.id)).toEqual(['1', '2'])
  })

  it('addProject stores the error and rethrows', async () => {
    service.getAll.mockResolvedValue([])
    service.create.mockRejectedValue(new Error('Create failed'))

    const { result } = renderHook(() => useProjects())
    await waitFor(() => expect(result.current.loading).toBe(false))

    await act(async () => {
      await expect(result.current.addProject({ title: 'x' })).rejects.toThrow('Create failed')
    })

    expect(result.current.error).toBe('Create failed')
  })

  it('addProject uses a default message for non-Error rejections', async () => {
    service.getAll.mockResolvedValue([])
    service.create.mockRejectedValue('nope')

    const { result } = renderHook(() => useProjects())
    await waitFor(() => expect(result.current.loading).toBe(false))

    await act(async () => {
      await expect(result.current.addProject({ title: 'x' })).rejects.toBe('nope')
    })

    expect(result.current.error).toBe('Failed to create project')
  })

  it('removeProject removes the project from the list', async () => {
    service.getAll.mockResolvedValue([makeProject('1'), makeProject('2')])
    service.delete.mockResolvedValue(undefined)

    const { result } = renderHook(() => useProjects())
    await waitFor(() => expect(result.current.loading).toBe(false))

    await act(async () => {
      await result.current.removeProject('1')
    })

    expect(result.current.projects.map((p) => p.id)).toEqual(['2'])
  })

  it('removeProject stores the error and rethrows', async () => {
    service.getAll.mockResolvedValue([makeProject('1')])
    service.delete.mockRejectedValue(new Error('Delete failed'))

    const { result } = renderHook(() => useProjects())
    await waitFor(() => expect(result.current.loading).toBe(false))

    await act(async () => {
      await expect(result.current.removeProject('1')).rejects.toThrow('Delete failed')
    })

    expect(result.current.error).toBe('Delete failed')
    expect(result.current.projects).toHaveLength(1)
  })

  it('removeProject uses a default message for non-Error rejections', async () => {
    service.getAll.mockResolvedValue([makeProject('1')])
    service.delete.mockRejectedValue('nope')

    const { result } = renderHook(() => useProjects())
    await waitFor(() => expect(result.current.loading).toBe(false))

    await act(async () => {
      await expect(result.current.removeProject('1')).rejects.toBe('nope')
    })

    expect(result.current.error).toBe('Failed to delete project')
  })
})
