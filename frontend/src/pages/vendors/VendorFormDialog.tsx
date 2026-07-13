import { FormEvent, useEffect, useState } from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { vendorService } from "@/services/vendorItemService";
import { Vendor } from "@/services/vendorItemService";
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

interface VendorFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  vendor: Vendor | null; // null = mode create
  onSaved: () => void;
}

export function VendorFormDialog({
  open,
  onOpenChange,
  vendor,
  onSaved,
}: VendorFormDialogProps) {
  const isEdit = Boolean(vendor);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [contact_person, setContactPerson] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [npwp, setNpwp] = useState("");
  const [payment_term_days, setPaymentTermDays] = useState<number | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string[]>>({});

  useEffect(() => {
    if (open) {
      setName(vendor?.name ?? "");
      setCode(vendor?.code ?? "");
      setContactPerson(vendor?.contact_person ?? "");
      setPhone(vendor?.phone ?? "");
      setEmail(vendor?.email ?? "");
      setAddress(vendor?.address ?? "");
      setNpwp(vendor?.npwp ?? "");
      setPaymentTermDays(vendor?.payment_term_days ? Number(vendor.payment_term_days) : null);
      setErrors({});
    }
  }, [open, vendor]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setIsSaving(true);
    setErrors({});

    const payload = {
      name,
      code,
      contact_person,
      phone,
      email: email || null,
      address: address || null,
      npwp: npwp || null,
      payment_term_days: payment_term_days ? Number(payment_term_days) : null,
    };

    try {
      if (isEdit && vendor) {
        await vendorService.update(vendor.id, payload);
        toast.success("Supplier berhasil diperbarui");
      } else {
        await vendorService.create(payload);
        toast.success("Supplier berhasil dibuat");
      }
      onOpenChange(false);
      onSaved();
    } catch (err: any) {
      if (err?.response?.status === 422) {
        setErrors(err.response.data.errors ?? {});
      } else {
        toast.error("Gagal menyimpan supplier");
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
            <Label>Nama Supplier</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} required />
            {errors.name?.[0] && <p className="text-xs text-destructive">{errors.name[0]}</p>}
          </div>

          <div className="space-y-2">
            <Label>Kode Supplier</Label>
            <Input
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="VND-001"
              required
            />
            {errors.code?.[0] && <p className="text-xs text-destructive">{errors.code[0]}</p>}
          </div>
          
          <div className="space-y-2">
            <Label>Kontak / Orang</Label>
            <Input
              value={contact_person}
              onChange={(e) => setContactPerson(e.target.value)}
              required
            />
            {errors.contact_person?.[0] && <p className="text-xs text-destructive">{errors.contact_person[0]}</p>}
          </div>

          <div className="space-y-2">
            <Label>No. HP</Label>
            <Input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
            />
            {errors.phone?.[0] && <p className="text-xs text-destructive">{errors.phone[0]}</p>}
          </div>

          <div className="space-y-2">
            <Label>Email</Label>
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            {errors.email?.[0] && <p className="text-xs text-destructive">{errors.email[0]}</p>}
          </div>

          <div className="space-y-2">
            <Label>Alamat</Label>
            <Textarea value={address} onChange={(e) => setAddress(e.target.value)} />
          </div>

          <div className="space-y-2">
            <Label>NPWP</Label>
            <Input
              value={npwp}
              onChange={(e) => setNpwp(e.target.value)}
            />
            {errors.npwp?.[0] && <p className="text-xs text-destructive">{errors.npwp[0]}</p>}
          </div>

          <div className="space-y-2">
            <Label>Pembayaran</Label>
            <Input
              type="number"
              min={1}
              value={payment_term_days}
              onChange={(e) => setPaymentTermDays(e.target.valueAsNumber)}
            />
            {errors.payment_term_days?.[0] && <p className="text-xs text-destructive">{errors.payment_term_days[0]}</p>}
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
