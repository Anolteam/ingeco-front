import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from './apiClient'
import { projectService } from './projectService'
import type { Project } from '../types/project'

vi.mock('./apiClient', () => ({ apiClient: vi.fn() }))

const project: Project = {
  id: 'p1',
  title: 'Demo',
  status: 'active',
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
}

const mockedClient = vi.mocked(apiClient)

describe('projectService', () => {
  beforeEach(() => {
    mockedClient.mockReset()
  })

  it('getAll returns the list of projects', async () => {
    mockedClient.mockResolvedValue({ success: true, data: [project] })

    await expect(projectService.getAll()).resolves.toEqual([project])
    expect(mockedClient).toHaveBeenCalledWith('/projects')
  })

  it('getById returns a single project', async () => {
    mockedClient.mockResolvedValue({ success: true, data: project })

    await expect(projectService.getById('p1')).resolves.toEqual(project)
    expect(mockedClient).toHaveBeenCalledWith('/projects/p1')
  })

  it('create posts the DTO', async () => {
    mockedClient.mockResolvedValue({ success: true, data: project })

    await expect(projectService.create({ title: 'Demo' })).resolves.toEqual(project)
    expect(mockedClient).toHaveBeenCalledWith('/projects', {
      method: 'POST',
      body: JSON.stringify({ title: 'Demo' }),
    })
  })

  it('update puts the DTO', async () => {
    mockedClient.mockResolvedValue({ success: true, data: project })

    await expect(projectService.update('p1', { title: 'New' })).resolves.toEqual(project)
    expect(mockedClient).toHaveBeenCalledWith('/projects/p1', {
      method: 'PUT',
      body: JSON.stringify({ title: 'New' }),
    })
  })

  it('delete calls the DELETE endpoint', async () => {
    mockedClient.mockResolvedValue({ success: true, data: null })

    await expect(projectService.delete('p1')).resolves.toBeUndefined()
    expect(mockedClient).toHaveBeenCalledWith('/projects/p1', { method: 'DELETE' })
  })
})
