import api from "./axios";
import type {
  AuthResponse,
  ForgotPasswordRequest,
  GoogleLoginRequest,
  LoginRequest,
  RegisterRequest,
  ResetPasswordRequest,
} from "../types/auth";

export async function login(request: LoginRequest): Promise<AuthResponse> {
  const response = await api.post<AuthResponse>("/auth/login", request);
  return response.data;
}

export async function register(request: RegisterRequest): Promise<AuthResponse> {
  const response = await api.post<AuthResponse>("/auth/register", request);
  return response.data;
}

export async function googleLogin(request: GoogleLoginRequest): Promise<AuthResponse> {
  const response = await api.post<AuthResponse>("/auth/google", request);
  return response.data;
}

/** False when the server has no mail settings. */
export async function isPasswordResetAvailable(): Promise<boolean> {
  const response = await api.get<{ isAvailable: boolean }>("/auth/password-reset");
  return response.data.isAvailable;
}

export async function forgotPassword(request: ForgotPasswordRequest): Promise<void> {
  await api.post("/auth/forgot-password", request);
}

export async function resetPassword(request: ResetPasswordRequest): Promise<void> {
  await api.post("/auth/reset-password", request);
}
