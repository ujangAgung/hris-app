import { hrmApi } from "@/lib/api";
import { PaginatedResponse, Position } from "@/types";

export interface PositionListParams {
  branch_id?: number;
  division?: string;
  level?: number;
  per_page?: number;
  page?: number;
}

export interface PositionPayload {
  name: string;
  level?: number;
  division?: string;
  parent_position_id?: number | null;
  branch_id?: number | null;
  is_active?: boolean;
}

export const positionService = {
  list: (params?: PositionListParams) =>
    hrmApi
      .get<PaginatedResponse<Position>>("/positions", { params })
      .then((res) => res.data),

  get: (id: number) => hrmApi.get<Position>(`/positions/${id}`).then((res) => res.data),

  create: (payload: PositionPayload) =>
      hrmApi.post("/positions", payload).then((res) => res.data),
  
    update: (id: number, payload: Partial<PositionPayload>) =>
      hrmApi.put(`/positions/${id}`, payload).then((res) => res.data),
  
    remove: (id: number) => hrmApi.delete(`/positions/${id}`).then((res) => res.data),
};
