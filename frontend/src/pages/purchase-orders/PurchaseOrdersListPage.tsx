import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Loader2, Eye } from "lucide-react";
import { toast } from "sonner";
import { purchaseOrderService } from "@/services/purchaseOrderService";
import { PurchaseOrder, PurchaseOrderStatus } from "@/types";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { StatusBadge } from "@/components/StatusBadge";
import { useAuthStore, hasRole } from "@/store/authStore";

const STATUS_OPTIONS: { value: PurchaseOrderStatus | "all"; label: string }[] = [
  { value: "all", label: "Semua Status" },
  { value: "draft", label: "Draft" },
  { value: "submitted", label: "Diajukan" },
  { value: "approved", label: "Disetujui" },
  { value: "rejected", label: "Ditolak" },
  { value: "received", label: "Diterima" },
  { value: "cancelled", label: "Dibatalkan" },
];

function formatCurrency(value: number) {
  return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(value);
}

export function PurchaseOrdersListPage() {
  const user = useAuthStore((s) => s.user);
  const canCreate = hasRole(user, "superadmin", "admin_cabang");

  const [orders, setOrders] = useState<PurchaseOrder[]>([]);
  const [status, setStatus] = useState("all");
  const [isLoading, setIsLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);

  useEffect(() => {
    loadOrders();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, page]);

  async function loadOrders() {
    setIsLoading(true);
    try {
      const res = await purchaseOrderService.list({
        page,
        per_page: 15,
        status: status !== "all" ? (status as PurchaseOrderStatus) : undefined,
      });
      setOrders(res.data);
      setLastPage(res.last_page);
    } catch {
      toast.error("Gagal memuat data purchase order");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Purchase Order</h1>
          <p className="text-muted-foreground">Kelola pengajuan pembelian barang ke vendor.</p>
        </div>
        {canCreate && (
          <Button asChild>
            <Link to="/purchase-orders/new">
              <Plus className="h-4 w-4" />
              Buat PO
            </Link>
          </Button>
        )}
      </div>

      <Card className="p-4">
        <Select value={status} onValueChange={(v) => { setStatus(v); setPage(1); }}>
          <SelectTrigger className="w-full sm:w-56">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {STATUS_OPTIONS.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Card>

      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>No. PO</TableHead>
              <TableHead>Cabang</TableHead>
              <TableHead>Vendor</TableHead>
              <TableHead>Tanggal PO</TableHead>
              <TableHead>Total</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={7} className="h-24 text-center">
                  <Loader2 className="mx-auto h-5 w-5 animate-spin text-muted-foreground" />
                </TableCell>
              </TableRow>
            ) : orders.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="h-24 text-center text-muted-foreground">
                  Belum ada purchase order.
                </TableCell>
              </TableRow>
            ) : (
              orders.map((po) => (
                <TableRow key={po.id}>
                  <TableCell className="font-mono text-xs font-medium">{po.po_number}</TableCell>
                  <TableCell>{po.branch_name}</TableCell>
                  <TableCell>{po.vendor?.name ?? `#${po.vendor_id}`}</TableCell>
                  <TableCell>{po.tanggal_po}</TableCell>
                  <TableCell>{formatCurrency(Number(po.total_amount))}</TableCell>
                  <TableCell>
                    <StatusBadge status={po.status} />
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="sm" asChild>
                      <Link to={`/purchase-orders/${po.id}`}>
                        <Eye className="h-4 w-4" />
                        Detail
                      </Link>
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Card>

      {lastPage > 1 && (
        <div className="flex items-center justify-center gap-2">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            Sebelumnya
          </Button>
          <span className="text-sm text-muted-foreground">Halaman {page} dari {lastPage}</span>
          <Button variant="outline" size="sm" disabled={page >= lastPage} onClick={() => setPage((p) => p + 1)}>
            Selanjutnya
          </Button>
        </div>
      )}
    </div>
  );
}
