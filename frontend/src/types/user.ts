export interface CurrentUser {
  id: string;
  fullName: string;
  email: string;
  roles: string[];
  isBlocked: boolean;
  createdAt: string;
  /** Items returned to other people. */
  returnedCount: number;
  /** False for people who only sign in with Google. */
  hasPassword: boolean;
}

/** The password, or the email address from people without one. */
export type DeleteMyAccountRequest = { currentPassword: string } | { email: string };

export interface BlockedUser {
  id: string;
  fullName: string;
}

export interface UpdateMyEmailRequest {
  newEmail: string;
  currentPassword: string;
}

export interface ChangeMyPasswordRequest {
  currentPassword: string;
  newPassword: string;
}

export interface AdminUserItem {
  id: string;
  fullName: string;
  email: string;
  roles: string[];
  isBlocked: boolean;
  createdAt: string;
}

export interface AdminUpdateUserRoleRequest {
  role: string;
}

export interface AdminUpdateUserBlockStatusRequest {
  isBlocked: boolean;
}