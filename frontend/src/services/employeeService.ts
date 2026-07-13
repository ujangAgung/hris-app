import { hrmApi } from "@/lib/api";
import { Employee, EmployeeStatus, OrgTreeResponse, PaginatedResponse } from "@/types";

export interface EmployeeListParams {
  branch_id?: number;
  division?: string;
  level?: number;
  status?: EmployeeStatus;
  search?: string;
  per_page?: number;
  page?: number;
}

export interface EmployeePayload {
  user_id?: number;
  nama_lengkap: string;
  nomor_induk_karyawan: string;
  alamat?: string | null;
  branch_id: number;
  position_id: number;
  tanggal_gabung: string;
  tanggal_mulai_kontrak: string;
  tanggal_akhir_kontrak?: string | null;
  status?: EmployeeStatus;
}

export interface branchAtt {
  id: number;
  name: string;
}

export interface positionAtt {
  id: number;
  name: string;
}

export interface EmployeeContractAlmostUp {
  id: number;
  nama_lengkap: string;
  nomor_induk_karyawan: string;
  branch: branchAtt;
  position: positionAtt;
}

export const employeeService = {
  list: (params?: EmployeeListParams) =>
    hrmApi
      .get<PaginatedResponse<Employee>>("/employees", { params })
      .then((res) => res.data),

  get: (id: number) => hrmApi.get<Employee>(`/employees/${id}`).then((res) => res.data),

  create: (payload: EmployeePayload) =>
    hrmApi.post("/employees", payload).then((res) => res.data),

  update: (id: number, payload: Partial<EmployeePayload>) =>
    hrmApi.put(`/employees/${id}`, payload).then((res) => res.data),

  remove: (id: number) => hrmApi.delete(`/employees/${id}`).then((res) => res.data),

  restore: (id: number) => hrmApi.patch(`/employees/${id}/restore`).then((res) => res.data),

  orgTree: (id: number) =>
    hrmApi.get<OrgTreeResponse>(`/employees/${id}/org-tree`).then((res) => res.data),

  contractAlmostUp: () =>
    hrmApi.get<EmployeeContractAlmostUp>('/employees/contract-almost-up').then((res) => res.data)
};
