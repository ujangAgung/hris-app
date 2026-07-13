import { authApi } from "@/lib/api";
import { AuthUser } from "@/store/authStore";
import { User, PaginatedResponse } from "@/types";

export interface LoginPayload {
  email: string;
  password: string;
}

export interface LoginResponse {
  message: string;
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
  user: AuthUser;
}

export interface UserListParams {
  search?: string;
  role: string;
  branch_id: number;
  root_only?: boolean;
  is_active?: boolean;
  per_page?: number;
  page?: number;
}

export interface UserPayload {
  name: string;
  email: string;
  role: string;
  branch_id?: number | null;
  is_active?: boolean;
}

export const authService = {
  login: (payload: LoginPayload) =>
    authApi.post<LoginResponse>("/auth/login", payload).then((res) => res.data),

  logout: (refreshToken: string | null) =>
    authApi.post("/auth/logout", { refresh_token: refreshToken }).then((res) => res.data),

  me: () => authApi.get<AuthUser>("/auth/me").then((res) => res.data),

  list: (params?: UserListParams) =>
    authApi
      .get<PaginatedResponse<User>>("/users", { params })
      .then((res) => res.data),

  get: (id: number) => authApi.get<User>(`/users/${id}`).then((res) => res.data),

  create: (payload: UserPayload) =>
    authApi.post("/users", payload).then((res) => res.data),

  update: (id: number, payload: Partial<UserPayload>) =>
    authApi.put(`/users/${id}`, payload).then((res) => res.data),

  remove: (id: number) => authApi.delete(`/users/${id}`).then((res) => res.data),
};
