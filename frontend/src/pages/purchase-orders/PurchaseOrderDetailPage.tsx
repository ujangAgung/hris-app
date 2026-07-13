import { FormEvent, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { ArrowLeft, Loader2, Send, Check, X, PackageCheck, Ban , FileDown} from "lucide-react";
import { purchaseOrderService } from "@/services/purchaseOrderService";
import { PurchaseOrder } from "@/types";
import { useAuthStore, hasRole } from "@/store/authStore";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { StatusBadge } from "@/components/StatusBadge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";

function formatCurrency(value: number) {
  return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(value);
}

export function PurchaseOrderDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);

  const [po, setPo] = useState<PurchaseOrder | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");

  useEffect(() => {
    loadPo();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function loadPo() {
    setIsLoading(true);
    try {
      const res = await purchaseOrderService.get(Number(id));
      setPo(res);
    } catch {
      toast.error("Gagal memuat detail PO");
    } finally {
      setIsLoading(false);
    }
  }

  async function runAction(action: string, fn: () => Promise<any>) {
    setActionLoading(action);
    try {
      await fn();
      toast.success("Berhasil memperbarui status PO");
      loadPo();
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? "Aksi gagal dilakukan");
    } finally {
      setActionLoading(null);
    }
  }

  async function handleExportPdf() {
    if (!po) return;
    setActionLoading("export-pdf");
    try {
      const { exportPurchaseOrderToPdf } = await import("@/lib/pdf");
      exportPurchaseOrderToPdf(po);
      toast.success("PDF berhasil diunduh");
    } catch (err) {
      console.error("Gagal export PDF:", err);
      toast.error("Gagal membuat PDF");
    } finally {
      setActionLoading(null);
    }
  }

  async function handleReject(e: FormEvent) {
    e.preventDefault();
    if (!po) return;
    setActionLoading("reject");
    try {
      await purchaseOrderService.reject(po.id, rejectionReason);
      toast.success("PO berhasil ditolak");
      setRejectDialogOpen(false);
      setRejectionReason("");
      loadPo();
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? "Gagal menolak PO");
    } finally {
      setActionLoading(null);
    }
  }

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!po) {
    return <p className="text-muted-foreground">PO tidak ditemukan.</p>;
  }

  const isOwnerOrBranchAdmin =
    user?.id === po.requested_by ||
    (user?.role === "admin_cabang" && user?.branch_id === po.branch_id);

  const canEditItems = po.status === "draft" && (isOwnerOrBranchAdmin || hasRole(user, "superadmin"));
  const canSubmit = po.status === "draft" && (isOwnerOrBranchAdmin || hasRole(user, "superadmin"));
  const canApproveReject = po.status === "submitted" && hasRole(user, "admin_purchasing", "superadmin");
  const canReceive =
    po.status === "approved" &&
    ((user?.role === "admin_cabang" && user?.branch_id === po.branch_id) || hasRole(user, "superadmin"));
  const canCancel =
    ["draft", "submitted", "approved"].includes(po.status) &&
    (isOwnerOrBranchAdmin || hasRole(user, "superadmin", "admin_purchasing"));

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon" asChild>
          <Link to="/purchase-orders">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{po.po_number}</h1>
          <p className="text-muted-foreground">{po.branch_name} ({po.branch_code})</p>
        </div>
        <div className="ml-auto flex items-center gap-3">
          <Button variant="outline" size="sm" onClick={handleExportPdf} disabled={actionLoading !== null}>
            {actionLoading === "export-pdf" ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4" />}
            Export PDF
          </Button>
          <StatusBadge status={po.status} />
        </div>
      </div>

      {po.status === "rejected" && po.rejection_reason && (
        <Card className="border-destructive/40 bg-destructive/5">
          <CardContent className="pt-6 text-sm">
            <span className="font-medium text-destructive">Alasan penolakan: </span>
            {po.rejection_reason}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Informasi PO</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-4 text-sm">
          <InfoField label="Vendor" value={po.vendor?.name ?? `#${po.vendor_id}`} />
          <InfoField label="Tanggal PO" value={po.tanggal_po} />
          <InfoField label="Tanggal Dibutuhkan" value={po.tanggal_dibutuhkan ?? "-"} />
          <InfoField label="Tanggal Pengiriman" value={po.tanggal_pengiriman ?? "-"} />
          <InfoField label="Catatan" value={po.catatan ?? "-"} />
          <InfoField label="Total" value={formatCurrency(Number(po.total_amount))} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Item Barang</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Item</TableHead>
                <TableHead>Qty</TableHead>
                <TableHead>Satuan</TableHead>
                <TableHead>Harga</TableHead>
                <TableHead>Subtotal</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {po.items?.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>{item.item_name}</TableCell>
                  <TableCell>{item.quantity}</TableCell>
                  <TableCell>{item.unit}</TableCell>
                  <TableCell>{formatCurrency(Number(item.unit_price))}</TableCell>
                  <TableCell>{formatCurrency(Number(item.subtotal ?? 0))}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {canEditItems && (
            <p className="mt-3 text-xs text-muted-foreground">
              PO masih berstatus draft — item bisa diubah lewat halaman edit (belum diimplementasikan di
              template ini, tinggal reuse form create dengan mode edit).
            </p>
          )}
        </CardContent>
      </Card>

      <div className="flex flex-wrap justify-end gap-2">
        {canCancel && (
          <Button
            variant="outline"
            onClick={() => runAction("cancel", () => purchaseOrderService.cancel(po.id))}
            disabled={actionLoading !== null}
          >
            {actionLoading === "cancel" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Ban className="h-4 w-4" />}
            Batalkan
          </Button>
        )}

        {canSubmit && (
          <Button
            onClick={() => runAction("submit", () => purchaseOrderService.submit(po.id))}
            disabled={actionLoading !== null}
          >
            {actionLoading === "submit" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            Submit
          </Button>
        )}

        {canApproveReject && (
          <>
            <Button
              variant="destructive"
              onClick={() => setRejectDialogOpen(true)}
              disabled={actionLoading !== null}
            >
              <X className="h-4 w-4" />
              Reject
            </Button>
            <Button
              onClick={() => runAction("approve", () => purchaseOrderService.approve(po.id))}
              disabled={actionLoading !== null}
            >
              {actionLoading === "approve" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
              Approve
            </Button>
          </>
        )}

        {canReceive && (
          <Button
            onClick={() => runAction("receive", () => purchaseOrderService.receive(po.id))}
            disabled={actionLoading !== null}
          >
            {actionLoading === "receive" ? <Loader2 className="h-4 w-4 animate-spin" /> : <PackageCheck className="h-4 w-4" />}
            Konfirmasi Diterima
          </Button>
        )}
      </div>

      <Dialog open={rejectDialogOpen} onOpenChange={setRejectDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Tolak Purchase Order</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleReject} className="space-y-4">
            <div className="space-y-2">
              <Label>Alasan Penolakan</Label>
              <Textarea
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="Jelaskan alasan PO ini ditolak..."
                required
                minLength={5}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setRejectDialogOpen(false)}>
                Batal
              </Button>
              <Button type="submit" variant="destructive" disabled={actionLoading === "reject"}>
                {actionLoading === "reject" && <Loader2 className="h-4 w-4 animate-spin" />}
                Tolak PO
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function InfoField({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="font-medium">{value}</div>
    </div>
  );
}
