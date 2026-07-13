import { FormEvent, useEffect, useState } from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { branchService } from "@/services/branchService";
import { itemService, Vendor, vendorService } from "@/services/vendorItemService";
import { Branch } from "@/types";
import { Item } from "@/services/vendorItemService";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface ItemFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item: Item | null; // null = mode create
  onSaved: () => void;
}

export function ItemFormDialog({
  open,
  onOpenChange,
  item,
  onSaved,
}: ItemFormDialogProps) {
  const isEdit = Boolean(item);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [unit, setUnit] = useState("");
  const [default_vendor_id, setDefaultVendorId] = useState<string>("none");
  const [isSaving, setIsSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [vendors, setVendors] = useState<Vendor[]>([]);

  useEffect(() => {
    vendorService.list().then((res) => setVendors(Array.isArray(res) ? res : res.data)).catch(() => {});

    if (open) {
      setName(item?.name ?? "");
      setCode(item?.code ?? "");
      setDescription(item?.description ?? "");
      setCategory(item?.category ?? "");
      setUnit(item?.unit ?? "");
      setDefaultVendorId(item?.default_vendor_id ? String(item.default_vendor_id) : "none");
      setErrors({});
    }
  }, [open, item]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setIsSaving(true);
    setErrors({});

    const payload = {
      name,
      code,
      description: description || null,
      category: category || null,
      unit: unit || null,
      default_vendor_id: default_vendor_id !== "none" ? Number(default_vendor_id) : null,
    };

    try {
      if (isEdit && item) {
        await itemService.update(item.id, payload);
        toast.success("Barang berhasil diperbarui");
      } else {
        await itemService.create(payload);
        toast.success("Barang berhasil dibuat");
      }
      onOpenChange(false);
      onSaved();
    } catch (err: any) {
      if (err?.response?.status === 422) {
        setErrors(err.response.data.errors ?? {});
      } else {
        toast.error("Gagal menyimpan barang");
      }
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit Cabang" : "Tambah Cabang"}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label>Nama Barang</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} required />
            {errors.name?.[0] && <p className="text-xs text-destructive">{errors.name[0]}</p>}
          </div>

          <div className="space-y-2">
            <Label>Kode Barang</Label>
            <Input
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="brg-01"
              required
            />
            {errors.code?.[0] && <p className="text-xs text-destructive">{errors.code[0]}</p>}
          </div>

          <div className="space-y-2">
            <Label>Deskripsi</Label>
            <Textarea value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>

          <div className="space-y-2">
            <Label>Kategori</Label>
            <Input
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="ATK, Elektronik, Furnitur,Kebersihan, dll"
              required
            />
            {errors.category?.[0] && <p className="text-xs text-destructive">{errors.category[0]}</p>}
          </div>

          <div className="space-y-2">
            <Label>Unit</Label>
            <Input
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              placeholder="pcs, box, rim, unit, kg, liter, dll"
              required
            />
            {errors.unit?.[0] && <p className="text-xs text-destructive">{errors.unit[0]}</p>}
          </div>

          <div className="space-y-2">
            <Label>Vendor</Label>
            <Select value={default_vendor_id} onValueChange={setDefaultVendorId}>
              <SelectTrigger>
                <SelectValue placeholder="Pilih vendor" />
              </SelectTrigger>
              <SelectContent>
                {vendors.map((v) => (
                  <SelectItem key={v.id} value={String(v.id)}>{v.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.vendor_id?.[0] && <p className="text-xs text-destructive">{errors.vendor_id[0]}</p>}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Batal
            </Button>
            <Button type="submit" disabled={isSaving}>
              {isSaving && <Loader2 className="h-4 w-4 animate-spin" />}
              Simpan
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
