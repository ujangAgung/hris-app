import { purchasingApi } from "@/lib/api";
import { PaginatedResponse, PurchaseOrder, PurchaseOrderStatus } from "@/types";

export interface PurchaseOrderListParams {
  status?: PurchaseOrderStatus;
  branch_id?: number;
  vendor_id?: number;
  date_from?: string;
  date_to?: string;
  per_page?: number;
  page?: number;
}

export interface PurchaseOrderItemPayload {
  item_id: number;
  quantity: number;
  unit_price: number;
  notes?: string | null;
}

export interface PurchaseOrderCreatePayload {
  branch_id: number;
  vendor_id: number;
  tanggal_dibutuhkan?: string | null;
  catatan?: string | null;
  items?: PurchaseOrderItemPayload[];
}

export const purchaseOrderService = {
  list: (params?: PurchaseOrderListParams) =>
    purchasingApi
      .get<PaginatedResponse<PurchaseOrder>>("/purchase-orders", { params })
      .then((res) => res.data),

  get: (id: number) =>
    purchasingApi.get<PurchaseOrder>(`/purchase-orders/${id}`).then((res) => res.data),

  create: (payload: PurchaseOrderCreatePayload) =>
    purchasingApi.post("/purchase-orders", payload).then((res) => res.data),

  updateItems: (id: number, items: PurchaseOrderItemPayload[]) =>
    purchasingApi
      .put(`/purchase-orders/${id}/items`, { items })
      .then((res) => res.data),

  submit: (id: number) =>
    purchasingApi.patch(`/purchase-orders/${id}/submit`).then((res) => res.data),

  approve: (id: number) =>
    purchasingApi.patch(`/purchase-orders/${id}/approve`).then((res) => res.data),

  reject: (id: number, rejection_reason: string) =>
    purchasingApi
      .patch(`/purchase-orders/${id}/reject`, { rejection_reason })
      .then((res) => res.data),

  receive: (id: number, tanggal_pengiriman?: string) =>
    purchasingApi
      .patch(`/purchase-orders/${id}/receive`, { tanggal_pengiriman })
      .then((res) => res.data),

  cancel: (id: number) =>
    purchasingApi.patch(`/purchase-orders/${id}/cancel`).then((res) => res.data),
};
