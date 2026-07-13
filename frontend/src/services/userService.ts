import { authApi } from "@/lib/api";
import { PaginatedResponse, UserAccount, UserRole } from "@/types";

export interface UserListParams {
  role?: UserRole;
  branch_id?: number;
  search?: string;
  per_page?: number;
  page?: number;
}

export interface UserPayload {
  name: string;
  email: string;
  password?: string; // wajib saat create, opsional saat update
  role: UserRole;
  branch_id?: number | null;
  is_active?: boolean;
}

// Endpoint mengikuti persis routes yang sudah didefinisikan di Auth Service:
// prefix('users') + middleware(['auth:api', 'role:superadmin'])
export const userService = {
  list: (params?: UserListParams) =>
    authApi.get<PaginatedResponse<UserAccount>>("/users", { params }).then((res) => res.data),

  get: (id: number) => authApi.get<UserAccount>(`/users/${id}`).then((res) => res.data),

  create: (payload: UserPayload) =>
    authApi.post("/users", payload).then((res) => res.data),

  update: (id: number, payload: Partial<UserPayload>) =>
    authApi.put(`/users/${id}`, payload).then((res) => res.data),

  // Sesuai route kamu: DELETE /users/{id}/deactivate (bukan PATCH)
  deactivate: (id: number) =>
    authApi.delete(`/users/${id}/deactivate`).then((res) => res.data),

  activate: (id: number) =>
    authApi.patch(`/users/${id}/activate`).then((res) => res.data),
};

export const ROLE_LABELS: Record<UserRole, string> = {
  superadmin: "Super Admin",
  admin_hrd: "Admin HRD",
  admin_cabang: "Admin Cabang",
  karyawan: "Karyawan",
  admin_purchasing: "Admin Purchasing",
  staff_purchasing: "Staff Purchasing",
};

export const ALL_ROLES: UserRole[] = [
  "superadmin",
  "admin_hrd",
  "admin_cabang",
  "karyawan",
  "admin_purchasing",
  "staff_purchasing",
];
