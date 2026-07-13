import { hrmApi } from "@/lib/api";
import { Branch, PaginatedResponse } from "@/types";

export interface BranchListParams {
  search?: string;
  parent_id?: number;
  root_only?: boolean;
  is_active?: boolean;
  per_page?: number;
  page?: number;
}

export interface BranchPayload {
  name: string;
  code: string;
  parent_id?: number | null;
  address?: string | null;
  is_active?: boolean;
}

export const branchService = {
  list: (params?: BranchListParams) =>
    hrmApi
      .get<PaginatedResponse<Branch>>("/branches", { params })
      .then((res) => res.data),

  get: (id: number) => hrmApi.get<Branch>(`/branches/${id}`).then((res) => res.data),

  create: (payload: BranchPayload) =>
    hrmApi.post("/branches", payload).then((res) => res.data),

  update: (id: number, payload: Partial<BranchPayload>) =>
    hrmApi.put(`/branches/${id}`, payload).then((res) => res.data),

  remove: (id: number) => hrmApi.delete(`/branches/${id}`).then((res) => res.data),
};
