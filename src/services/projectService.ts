import { apiClient } from './apiClient';
import type { Project, CreateProjectDTO, UpdateProjectDTO, ApiResponse } from '../types/project';

export const projectService = {
  async getAll(): Promise<Project[]> {
    const res = await apiClient<ApiResponse<Project[]>>('/projects');
    return res.data;
  },

  async getById(id: string): Promise<Project> {
    const res = await apiClient<ApiResponse<Project>>(`/projects/${id}`);
    return res.data;
  },

  async create(data: CreateProjectDTO): Promise<Project> {
    const res = await apiClient<ApiResponse<Project>>('/projects', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return res.data;
  },

  async update(id: string, data: UpdateProjectDTO): Promise<Project> {
    const res = await apiClient<ApiResponse<Project>>(`/projects/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
    return res.data;
  },

  async delete(id: string): Promise<void> {
    await apiClient<ApiResponse<null>>(`/projects/${id}`, {
      method: 'DELETE',
    });
  },
};
