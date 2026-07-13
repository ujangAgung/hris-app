export interface Branch {
  id: number;
  name: string;
  code: string;
  parent_id: number | null;
  address: string | null;
  is_active: boolean;
  children?: Branch[];
  parent?: Branch | null;
}

export interface Position {
  id: number;
  name: string;
  level: number;
  division: string;
  parent_position_id: number | null;
  branch_id: number | null;
  is_active: boolean;
  branch: Branch
}

export type EmployeeStatus = "aktif" | "nonaktif" | "kontrak_berakhir";

export interface Employee {
  id: number;
  user_id: number;
  nama_lengkap: string;
  nomor_induk_karyawan: string;
  alamat: string | null;
  branch_id: number;
  position_id: number;
  tanggal_gabung: string;
  tanggal_mulai_kontrak: string;
  tanggal_akhir_kontrak: string | null;
  status: EmployeeStatus;
  branch?: Branch;
  position?: Position;
}

export interface OrgTreeNode {
  id: number;
  name: string;
  // level: number;
  division: string;
  // employees: { id: number; nama_lengkap: string; nomor_induk_karyawan: string }[];
  // subordinates?: OrgTreeNode[];
}

export interface PositionNode {
  id: number;
  name: string;
  division: string;
  parent_recursive: OrgTreeNode;
}

// export interface OrgTreeResponse {
//   employee: {
//     id: number;
//     nama_lengkap: string;
//     nomor_induk_karyawan: string;
//     branch: string;
//     position: string;
//   };
//   ancestor_chain: OrgTreeNode[];
//   subordinates: OrgTreeNode[];
// }

export interface OrgTreeResponse {
  id: number;
  nama_lengkap: string;
  nomor_induk_karyawan: string;
  branch: string;
  position: PositionNode;
  // ancestor_chain: OrgTreeNode[];
  // subordinates: OrgTreeNode[];
}

export type PurchaseOrderStatus =
  | "draft"
  | "submitted"
  | "approved"
  | "rejected"
  | "received"
  | "cancelled";

export interface PurchaseOrderItem {
  id?: number;
  purchase_order_id?: number;
  item_id: number;
  item_name?: string;
  quantity: number;
  unit?: string;
  unit_price: number;
  subtotal?: number;
  notes?: string | null;
}

export interface PurchaseOrder {
  id: number;
  po_number: string;
  branch_id: number;
  branch_name: string;
  branch_code: string;
  vendor_id: number;
  vendor?: { id: number; name: string };
  requested_by: number;
  status: PurchaseOrderStatus;
  tanggal_po: string;
  tanggal_dibutuhkan: string | null;
  tanggal_pengiriman: string | null;
  total_amount: number;
  catatan: string | null;
  rejection_reason: string | null;
  approved_by: number | null;
  approved_at: string | null;
  items?: PurchaseOrderItem[];
}

export interface PaginatedResponse<T> {
  data: T[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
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

export type UserRole =
  | "superadmin"
  | "admin_hrd"
  | "admin_cabang"
  | "karyawan"
  | "admin_purchasing"
  | "staff_purchasing";

export interface UserAccount {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  branch_id: number | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}