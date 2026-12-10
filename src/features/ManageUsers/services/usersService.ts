import { apiClient } from '../../../shared/services/apiClient';
import type { UserRole } from '../../../shared/types/domain';

export interface CreatedTechnicianResponse {
  id: string;
  name: string;
  email: string;
  phone_number?: string | null;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface ProvisionedUserResponse {
  username: string;
  password: string;
  role: UserRole;
  entity_id?: string | null;
}

export interface CognitoUserItem {
  id: string;
  username: string;
  full_name: string;
  email: string;
  role: UserRole;
  groups: string[];
  entity_id?: string | null;
  persisted_in_db: boolean;
  enabled: boolean;
  status: string;
  created_at: string;
}

export interface ListCognitoUsersResponse {
  items: CognitoUserItem[];
  total: number;
}

export async function createTechnicianRecord(payload: {
  name: string;
  email: string;
  phone_number?: string;
}): Promise<CreatedTechnicianResponse> {
  const { data } = await apiClient.post<CreatedTechnicianResponse>('/technicians', payload);
  return data;
}

export async function listCognitoUsers(): Promise<ListCognitoUsersResponse> {
  const { data } = await apiClient.get<ListCognitoUsersResponse>('/provision-user');
  return data;
}

export async function provisionCognitoUser(payload: {
  role: UserRole;
  username?: string;
  full_name: string;
  email: string;
  entity_id?: string;
}): Promise<ProvisionedUserResponse> {
  const { data } = await apiClient.post<ProvisionedUserResponse>('/provision-user', payload);
  return data;
}

export async function resetCognitoUserPassword(
  username: string,
): Promise<{ username: string; password: string }> {
  const { data } = await apiClient.put<{ username: string; password: string }>('/provision-user', {
    username,
  });
  return data;
}
