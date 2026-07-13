import { FormEvent, useEffect, useState } from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { branchService } from "@/services/branchService";
import { Branch } from "@/types";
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

interface BranchFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  branch: Branch | null; // null = mode create
  allBranches: Branch[];
  onSaved: () => void;
}

export function BranchFormDialog({
  open,
  onOpenChange,
  branch,
  allBranches,
  onSaved,
}: BranchFormDialogProps) {
  const isEdit = Boolean(branch);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [parentId, setParentId] = useState<string>("none");
  const [address, setAddress] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string[]>>({});

  useEffect(() => {
    if (open) {
      setName(branch?.name ?? "");
      setCode(branch?.code ?? "");
      setParentId(branch?.parent_id ? String(branch.parent_id) : "none");
      setAddress(branch?.address ?? "");
      setErrors({});
    }
  }, [open, branch]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setIsSaving(true);
    setErrors({});

    const payload = {
      name,
      code,
      parent_id: parentId !== "none" ? Number(parentId) : null,
      address: address || null,
    };

    try {
      if (isEdit && branch) {
        await branchService.update(branch.id, payload);
        toast.success("Cabang berhasil diperbarui");
      } else {
        await branchService.create(payload);
        toast.success("Cabang berhasil dibuat");
      }
      onOpenChange(false);
      onSaved();
    } catch (err: any) {
      if (err?.response?.status === 422) {
        setErrors(err.response.data.errors ?? {});
      } else {
        toast.error("Gagal menyimpan cabang");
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
            <Label>Nama Cabang</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} required />
            {errors.name?.[0] && <p className="text-xs text-destructive">{errors.name[0]}</p>}
          </div>

          <div className="space-y-2">
            <Label>Kode Cabang</Label>
            <Input
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="BDG"
              required
            />
            {errors.code?.[0] && <p className="text-xs text-destructive">{errors.code[0]}</p>}
          </div>

          <div className="space-y-2">
            <Label>Induk Cabang (opsional, untuk hierarki area)</Label>
            <Select value={parentId} onValueChange={setParentId}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Tidak ada (cabang utama)</SelectItem>
                {allBranches
                  .filter((b) => !branch || b.id !== branch.id)
                  .map((b) => (
                    <SelectItem key={b.id} value={String(b.id)}>{b.name}</SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Alamat</Label>
            <Textarea value={address} onChange={(e) => setAddress(e.target.value)} />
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
