import { purchasingApi } from "@/lib/api";
import { PaginatedResponse } from "@/types";

export interface Vendor {
  id: number;
  name: string;
  code: string;
  contact_person: string;
  phone: string;
  email?: string;
  address: string;
  npwp?: string;
  payment_term_days: number;
  is_active: boolean
}

export interface VendorListParams {
  search?: string;
  root_only?: boolean;
  is_active?: boolean;
  per_page?: number;
  page?: number;
}

export interface VendorPayload {
  name: string;
  code: string;
  contact_person: string;
  phone: string;
  email?: string;
  address: string;
  npwp?: string;
  payment_term_days: number,
  is_active?: boolean;
}

export interface Item {
  id: number;
  code: string;
  name: string;
  description?: string;
  category: string;
  unit: string;
  default_vendor_id: number;
  vendor: Vendor;
  last_price: number;
  is_active: boolean;
}

export interface ItemListParams {
  search?: string;
  root_only?: boolean;
  is_active?: boolean;
  per_page?: number;
  page?: number;
}

export interface ItemPayload {
  code: string;
  name: string;
  description?: string;
  category: string;
  unit: string;
  default_vendor_id: number,
  last_price: number,
  is_active?: boolean;
}

// CATATAN: endpoint /vendors dan /items diasumsikan sudah ada di Purchasing
// Service kamu (karena purchase_order_items sudah FK ke items & vendors).
// Kalau path/nama field-nya beda, tinggal sesuaikan di sini saja —
// seluruh halaman lain tidak perlu diubah.
export const vendorService = {
  list: () => purchasingApi.get<PaginatedResponse<Vendor> | Vendor[]>("/vendors").then((res) => res.data),

  getList: (params?: VendorListParams) =>
      purchasingApi
        .get<PaginatedResponse<Vendor>>("/vendors", { params })
        .then((res) => res.data),

  get: (id: number) => purchasingApi.get<Item>(`/vendors/${id}`).then((res) => res.data),
  
  create: (payload: VendorPayload) =>
    purchasingApi.post("/vendors", payload).then((res) => res.data),

  update: (id: number, payload: Partial<VendorPayload>) =>
    purchasingApi.put(`/vendors/${id}`, payload).then((res) => res.data),

  remove: (id: number) => purchasingApi.delete(`/vendors/${id}`).then((res) => res.data),
};

export const itemService = {
  list: () => purchasingApi.get<PaginatedResponse<Item> | Item[]>("/items").then((res) => res.data),

  getList: (params?: ItemListParams) =>
      purchasingApi
        .get<PaginatedResponse<Item>>("/items", { params })
        .then((res) => res.data),

  get: (id: number) => purchasingApi.get<Item>(`/items/${id}`).then((res) => res.data),
  
  create: (payload: ItemPayload) =>
    purchasingApi.post("/items", payload).then((res) => res.data),

  update: (id: number, payload: Partial<ItemPayload>) =>
    purchasingApi.put(`/items/${id}`, payload).then((res) => res.data),

  remove: (id: number) => purchasingApi.delete(`/items/${id}`).then((res) => res.data),
};
