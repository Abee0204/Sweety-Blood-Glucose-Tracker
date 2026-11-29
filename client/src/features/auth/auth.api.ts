import { api } from "../../lib/api";
import type {
  ChangePasswordInput,
  LoginInput,
  SignupInput,
  UpdateProfileInput,
} from "./auth.schema";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

interface AuthUserResponse {
  success: true;
  message: string;
  user: AuthUser;
}

interface MessageResponse {
  success: true;
  message: string;
}

export async function signup(input: SignupInput): Promise<AuthUser> {
  const response = await api.post<AuthUserResponse>("/api/auth/signup", input);
  return response.data.user;
}

export async function login(input: LoginInput): Promise<AuthUser> {
  const response = await api.post<AuthUserResponse>("/api/auth/login", input);
  return response.data.user;
}

export async function logout(): Promise<void> {
  await api.post<MessageResponse>("/api/auth/logout");
}

export async function getCurrentUser(): Promise<AuthUser> {
  const response = await api.get<AuthUserResponse>("/api/auth/me");
  return response.data.user;
}

export async function updateCurrentUser(input: UpdateProfileInput): Promise<AuthUser> {
  const response = await api.patch<AuthUserResponse>("/api/auth/me", input);
  return response.data.user;
}

export async function changePassword(input: ChangePasswordInput): Promise<void> {
  await api.patch<MessageResponse>("/api/auth/password", input);
}
