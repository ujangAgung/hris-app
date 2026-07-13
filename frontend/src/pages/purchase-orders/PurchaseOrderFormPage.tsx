import { FormEvent, useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { toast } from "sonner";
import { ArrowLeft, Loader2, Plus, Trash2 } from "lucide-react";
import { purchaseOrderService, PurchaseOrderItemPayload } from "@/services/purchaseOrderService";
import { branchService } from "@/services/branchService";
import { vendorService, itemService, Vendor, Item } from "@/services/vendorItemService";
import { Branch } from "@/types";
import { useAuthStore } from "@/store/authStore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem as SelectItemOption,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface ItemRow extends PurchaseOrderItemPayload {
  key: string;
}

function emptyRow(): ItemRow {
  return { key: crypto.randomUUID(), item_id: 0, quantity: 1, unit_price: 0, notes: "" };
}

export function PurchaseOrderFormPage() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);

  const [branches, setBranches] = useState<Branch[]>([]);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [items, setItems] = useState<Item[]>([]);

  const [branchId, setBranchId] = useState(user?.branch_id ? String(user.branch_id) : "");
  const [vendorId, setVendorId] = useState("");
  const [tanggalDibutuhkan, setTanggalDibutuhkan] = useState("");
  const [catatan, setCatatan] = useState("");
  const [rows, setRows] = useState<ItemRow[]>([emptyRow()]);
  const [isSaving, setIsSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string[]>>({});

  useEffect(() => {
    branchService.list({ per_page: 100, is_active: true }).then((res) => setBranches(res.data));
    vendorService.list().then((res) => setVendors(Array.isArray(res) ? res : res.data)).catch(() => {});
    itemService.list().then((res) => setItems(Array.isArray(res) ? res : res.data)).catch(() => {});
  }, []);

  function updateRow(key: string, patch: Partial<ItemRow>) {
    setRows((prev) => prev.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  }

  function addRow() {
    setRows((prev) => [...prev, emptyRow()]);
  }

  function removeRow(key: string) {
    setRows((prev) => (prev.length > 1 ? prev.filter((r) => r.key !== key) : prev));
  }

  const total = rows.reduce((sum, r) => sum + (Number(r.quantity) || 0) * (Number(r.unit_price) || 0), 0);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrors({});

    const validRows = rows.filter((r) => r.item_id);
    if (validRows.length === 0) {
      toast.error("Tambahkan minimal 1 item");
      return;
    }

    setIsSaving(true);
    try {
      const res = await purchaseOrderService.create({
        branch_id: Number(branchId),
        vendor_id: Number(vendorId),
        tanggal_dibutuhkan: tanggalDibutuhkan || null,
        catatan: catatan || null,
        items: validRows.map(({ key, ...rest }) => rest),
      });
      toast.success("PO berhasil dibuat sebagai draft");
      navigate(`/purchase-orders/${res.purchase_order.id}`);
    } catch (err: any) {
      if (err?.response?.status === 422) {
        setErrors(err.response.data.errors ?? {});
        toast.error("Periksa kembali form, ada data yang tidak valid");
      } else {
        toast.error(err?.response?.data?.message ?? "Gagal membuat PO");
      }
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon" asChild>
          <Link to="/purchase-orders">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <h1 className="text-2xl font-semibold tracking-tight">Buat Purchase Order</h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Informasi PO</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Cabang</Label>
                <Select value={branchId} onValueChange={setBranchId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Pilih cabang" />
                  </SelectTrigger>
                  <SelectContent>
                    {branches.map((b) => (
                      <SelectItemOption key={b.id} value={String(b.id)}>{b.name}</SelectItemOption>
                    ))}
                  </SelectContent>
                </Select>
                {errors.branch_id?.[0] && <p className="text-xs text-destructive">{errors.branch_id[0]}</p>}
              </div>

              <div className="space-y-2">
                <Label>Vendor</Label>
                <Select value={vendorId} onValueChange={setVendorId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Pilih vendor" />
                  </SelectTrigger>
                  <SelectContent>
                    {vendors.map((v) => (
                      <SelectItemOption key={v.id} value={String(v.id)}>{v.name}</SelectItemOption>
                    ))}
                  </SelectContent>
                </Select>
                {errors.vendor_id?.[0] && <p className="text-xs text-destructive">{errors.vendor_id[0]}</p>}
              </div>
            </div>

            <div className="space-y-2">
              <Label>Tanggal Dibutuhkan</Label>
              <Input type="date" value={tanggalDibutuhkan} onChange={(e) => setTanggalDibutuhkan(e.target.value)} />
            </div>

            <div className="space-y-2">
              <Label>Catatan</Label>
              <Textarea value={catatan} onChange={(e) => setCatatan(e.target.value)} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Item Barang</CardTitle>
            <Button type="button" variant="outline" size="sm" onClick={addRow}>
              <Plus className="h-4 w-4" />
              Tambah Item
            </Button>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[35%]">Item</TableHead>
                  <TableHead>Qty</TableHead>
                  <TableHead>Harga Satuan</TableHead>
                  <TableHead>Subtotal</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => (
                  <TableRow key={row.key}>
                    <TableCell>
                      <Select
                        value={row.item_id ? String(row.item_id) : ""}
                        onValueChange={(v) => updateRow(row.key, { item_id: Number(v) })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Pilih item" />
                        </SelectTrigger>
                        <SelectContent>
                          {items.map((it) => (
                            <SelectItemOption key={it.id} value={String(it.id)}>{it.name}</SelectItemOption>
                          ))}
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell>
                      <Input
                        type="number"
                        min={0.01}
                        step={0.01}
                        className="w-24"
                        value={row.quantity}
                        onChange={(e) => updateRow(row.key, { quantity: Number(e.target.value) })}
                      />
                    </TableCell>
                    <TableCell>
                      <Input
                        type="number"
                        min={0}
                        className="w-32"
                        value={row.unit_price}
                        onChange={(e) => updateRow(row.key, { unit_price: Number(e.target.value) })}
                      />
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-sm">
                      {new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(
                        (Number(row.quantity) || 0) * (Number(row.unit_price) || 0)
                      )}
                    </TableCell>
                    <TableCell>
                      <Button type="button" variant="ghost" size="icon" onClick={() => removeRow(row.key)}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            <div className="mt-4 flex justify-end text-sm font-medium">
              Total: {new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(total)}
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={() => navigate("/purchase-orders")}>
            Batal
          </Button>
          <Button type="submit" disabled={isSaving}>
            {isSaving && <Loader2 className="h-4 w-4 animate-spin" />}
            Simpan sebagai Draft
          </Button>
        </div>
      </form>
    </div>
  );
}
