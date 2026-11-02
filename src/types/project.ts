export interface Project {
  id: string;
  title: string;
  description?: string;
  status: 'active' | 'pending' | 'completed';
  created_at: string;
  updated_at: string;
}

export type CreateProjectDTO = Pick<Project, 'title'> & Partial<Pick<Project, 'description' | 'status'>>;
export type UpdateProjectDTO = Partial<Pick<Project, 'title' | 'description' | 'status'>>;

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

export interface ApiError {
  success: false;
  error: string;
  details?: unknown;
}
