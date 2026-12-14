import { apiClient } from './apiClient';
import type {
  LoginCredentialsDTO,
  OAuthAuthorizeResponse,
  OAuthProviderId,
  OAuthProviderInfo,
  RegisterUserDTO,
  TokenResponse,
  TypeProfil,
  UserDataExport,
  UserProfileUpdateDTO,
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

  async getOAuthProviders(): Promise<OAuthProviderInfo[]> {
    const res = await apiClient<ApiResponse<OAuthProviderInfo[]>>('/auth/oauth/providers');
    return res.data;
  },

  async getOAuthAuthorizeUrl(
    provider: OAuthProviderId,
    options: {
      mode: 'login' | 'register';
      typeProfil: Exclude<TypeProfil, 'admin'>;
      frontendOrigin: string;
    },
  ): Promise<OAuthAuthorizeResponse> {
    const params = new URLSearchParams({
      mode: options.mode,
      type_profil: options.typeProfil,
      frontend_origin: options.frontendOrigin,
    });
    const res = await apiClient<ApiResponse<OAuthAuthorizeResponse>>(
      `/auth/oauth/${provider}/authorize?${params.toString()}`,
    );
    return res.data;
  },

  async exchangeOAuthCode(code: string): Promise<TokenResponse> {
    const res = await apiClient<ApiResponse<TokenResponse>>('/auth/oauth/exchange', {
      method: 'POST',
      body: JSON.stringify({ code }),
    });
    return res.data;
  },

  async updateMe(token: string, payload: UserProfileUpdateDTO): Promise<UserRead> {
    const res = await apiClient<ApiResponse<UserRead>>('/auth/me', {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async deleteMe(token: string): Promise<void> {
    await apiClient<ApiResponse<null>>('/auth/me', {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  },

  async exportMyData(token: string): Promise<UserDataExport> {
    const res = await apiClient<ApiResponse<UserDataExport>>('/auth/me/export', {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    return res.data;
  },
};
