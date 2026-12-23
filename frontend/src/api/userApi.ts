import api from "./axios";
import type { AuthResponse } from "../types/auth";
import type {
  AdminUpdateUserBlockStatusRequest,
  AdminUpdateUserRoleRequest,
  AdminUserItem,
  BlockedUser,
  ChangeMyPasswordRequest,
  CurrentUser,
  DeleteMyAccountRequest,
  UpdateMyEmailRequest,
} from "../types/user";

export async function getCurrentUser(): Promise<CurrentUser> {
  const response = await api.get<CurrentUser>("/users/me");
  return response.data;
}

export async function updateMyEmail(request: UpdateMyEmailRequest): Promise<AuthResponse> {
  const response = await api.put<AuthResponse>("/users/me/email", request);
  return response.data;
}

export async function changeMyPassword(request: ChangeMyPasswordRequest): Promise<AuthResponse> {
  const response = await api.put<AuthResponse>("/users/me/password", request);
  return response.data;
}

export async function deleteMyAccount(request: DeleteMyAccountRequest): Promise<void> {
  await api.delete("/users/me", { data: request });
}

export async function getBlockedUsers(): Promise<BlockedUser[]> {
  const response = await api.get<BlockedUser[]>("/users/me/blocked");
  return response.data;
}

export async function blockUser(id: string): Promise<void> {
  await api.put(`/users/${id}/block`);
}

export async function unblockUser(id: string): Promise<void> {
  await api.delete(`/users/${id}/block`);
}

export async function getAdminUsers(): Promise<AdminUserItem[]> {
  const response = await api.get<AdminUserItem[]>("/users/admin");
  return response.data;
}

export async function updateAdminUserRole(
  id: string,
  request: AdminUpdateUserRoleRequest
): Promise<AdminUserItem> {
  const response = await api.put<AdminUserItem>(`/users/admin/${id}/role`, request);
  return response.data;
}

export async function updateAdminUserBlockStatus(
  id: string,
  request: AdminUpdateUserBlockStatusRequest
): Promise<AdminUserItem> {
  const response = await api.put<AdminUserItem>(
    `/users/admin/${id}/block-status`,
    request
  );
  return response.data;
}