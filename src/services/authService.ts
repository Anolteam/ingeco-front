import { apiClient } from './apiClient';
import type {
  LoginCredentialsDTO,
  RegisterUserDTO,
  TokenResponse,
  UserRead,
} from '../types/auth';
import type { ApiResponse } from '../types/project';

export const authService = {
  async register(data: RegisterUserDTO): Promise<UserRead> {
    const res = await apiClient<ApiResponse<UserRead>>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return res.data;
  },

  async login(credentials: LoginCredentialsDTO): Promise<TokenResponse> {
    const res = await apiClient<ApiResponse<TokenResponse>>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });
    return res.data;
  },

  async getMe(token: string): Promise<UserRead> {
    const res = await apiClient<ApiResponse<UserRead>>('/auth/me', {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    return res.data;
  },
};
