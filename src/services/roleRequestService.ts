import { apiClient } from './apiClient';
import type {
  CreateRoleRequestDTO,
  RoleRequestDecisionDTO,
  RoleRequestRead,
  StatutRoleRequest,
} from '../types/auth';
import type { ApiResponse } from '../types/project';

function authHeaders(token: string): HeadersInit {
  return { Authorization: `Bearer ${token}` };
}

export const roleRequestService = {
  async submit(token: string, payload: CreateRoleRequestDTO): Promise<RoleRequestRead> {
    const res = await apiClient<ApiResponse<RoleRequestRead>>('/role-requests', {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async listMine(token: string): Promise<RoleRequestRead[]> {
    const res = await apiClient<ApiResponse<RoleRequestRead[]>>('/role-requests/me', {
      headers: authHeaders(token),
    });
    return res.data;
  },

  async listAll(token: string, statut?: StatutRoleRequest): Promise<RoleRequestRead[]> {
    const query = statut ? `?statut=${encodeURIComponent(statut)}` : '';
    const res = await apiClient<ApiResponse<RoleRequestRead[]>>(`/role-requests${query}`, {
      headers: authHeaders(token),
    });
    return res.data;
  },

  async decide(
    token: string,
    requestId: number,
    decision: RoleRequestDecisionDTO,
  ): Promise<RoleRequestRead> {
    const res = await apiClient<ApiResponse<RoleRequestRead>>(
      `/role-requests/${requestId}/decision`,
      {
        method: 'PATCH',
        headers: authHeaders(token),
        body: JSON.stringify(decision),
      },
    );
    return res.data;
  },
};
