import { apiClient } from './apiClient';
import type {
  ChangePasswordDTO,
  ForgotPasswordDTO,
  ForgotPasswordResponse,
  LoginCredentialsDTO,
  RegisterUserDTO,
  ResetPasswordDTO,
  TokenResponse,
  UpdateUserDTO,
  UserRead,
} from '../types/auth';
import type { ApiResponse } from '../types/project';

function authHeaders(token: string): Record<string, string> {
  return {
    Authorization: `Bearer ${token}`,
  };
}

function sanitizeUserUpdate(dto: UpdateUserDTO): UpdateUserDTO {
  if (dto.usager_profile != null && dto.chauffeur_profile != null) {
    throw new Error('Impossible de fournir simultanément usager_profile et chauffeur_profile');
  }

  const payload: UpdateUserDTO = { ...dto };
  if (payload.nom == null) {
    delete payload.nom;
  }
  if (payload.prenom == null) {
    delete payload.prenom;
  }
  if (payload.usager_profile == null) {
    delete payload.usager_profile;
  }
  if (payload.chauffeur_profile == null) {
    delete payload.chauffeur_profile;
  }
  return payload;
}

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
      headers: authHeaders(token),
    });
    return res.data;
  },

  async updateMe(token: string, dto: UpdateUserDTO): Promise<UserRead> {
    const sanitized = sanitizeUserUpdate(dto);
    const res = await apiClient<ApiResponse<UserRead>>('/auth/me', {
      method: 'PATCH',
      headers: authHeaders(token),
      body: JSON.stringify(sanitized),
    });
    return res.data;
  },

  async deleteMe(token: string): Promise<void> {
    await apiClient<ApiResponse<null>>('/auth/me', {
      method: 'DELETE',
      headers: authHeaders(token),
    });
  },

  async changePassword(token: string, dto: ChangePasswordDTO): Promise<void> {
    await apiClient<ApiResponse<null>>('/auth/change-password', {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify(dto),
    });
  },

  async forgotPassword(dto: ForgotPasswordDTO): Promise<ForgotPasswordResponse> {
    const res = await apiClient<ApiResponse<ForgotPasswordResponse>>('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify(dto),
    });
    return res.data;
  },

  async resetPassword(dto: ResetPasswordDTO): Promise<void> {
    await apiClient<ApiResponse<null>>('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify(dto),
    });
  },
};
