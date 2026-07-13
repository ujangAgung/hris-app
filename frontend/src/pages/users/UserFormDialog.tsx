import { FormEvent, useEffect, useState } from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { ALL_ROLES, ROLE_LABELS, userService } from "@/services/userService";
import { branchService } from "@/services/branchService";
import { Branch, UserAccount, UserRole } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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

interface UserFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: UserAccount | null; // null = mode create
  onSaved: () => void;
}

const NO_BRANCH = "none";

export function UserFormDialog({ open, onOpenChange, user, onSaved }: UserFormDialogProps) {
  const isEdit = Boolean(user);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>("karyawan");
  const [branchId, setBranchId] = useState<string>(NO_BRANCH);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string[]>>({});

  useEffect(() => {
    branchService.list({ per_page: 100, is_active: true }).then((res) => setBranches(res.data));
  }, []);

  useEffect(() => {
    if (open) {
      setName(user?.name ?? "");
      setEmail(user?.email ?? "");
      setPassword("");
      setRole(user?.role ?? "karyawan");
      setBranchId(user?.branch_id ? String(user.branch_id) : NO_BRANCH);
      setErrors({});
    }
  }, [open, user]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setIsSaving(true);
    setErrors({});

    const payload = {
      name,
      email,
      role,
      branch_id: branchId !== NO_BRANCH ? Number(branchId) : null,
      ...(password ? { password } : {}),
    };

    try {
      if (isEdit && user) {
        await userService.update(user.id, payload);
        toast.success("User berhasil diperbarui");
      } else {
        await userService.create(payload as any);
        toast.success("User berhasil dibuat");
      }
      onOpenChange(false);
      onSaved();
    } catch (err: any) {
      if (err?.response?.status === 422) {
        setErrors(err.response.data.errors ?? {});
      } else {
        toast.error(err?.response?.data?.message ?? "Gagal menyimpan user");
      }
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit User" : "Tambah User"}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label>Nama Lengkap</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} required />
            {errors.name?.[0] && <p className="text-xs text-destructive">{errors.name[0]}</p>}
          </div>

          <div className="space-y-2">
            <Label>Email</Label>
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              disabled={isEdit} // biasanya email = identitas login, hindari ubah tanpa alur reset khusus
            />
            {errors.email?.[0] && <p className="text-xs text-destructive">{errors.email[0]}</p>}
          </div>

          <div className="space-y-2">
            <Label>{isEdit ? "Password Baru (kosongkan jika tidak diubah)" : "Password"}</Label>
            <Input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required={!isEdit}
              minLength={8}
            />
            {errors.password?.[0] && <p className="text-xs text-destructive">{errors.password[0]}</p>}
          </div>

          <div className="space-y-2">
            <Label>Role</Label>
            <Select value={role} onValueChange={(v) => setRole(v as UserRole)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ALL_ROLES.map((r) => (
                  <SelectItem key={r} value={r}>{ROLE_LABELS[r]}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.role?.[0] && <p className="text-xs text-destructive">{errors.role[0]}</p>}
          </div>

          <div className="space-y-2">
            <Label>Cabang (opsional, sesuai role)</Label>
            <Select value={branchId} onValueChange={setBranchId}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NO_BRANCH}>Tidak terikat cabang</SelectItem>
                {branches.map((b) => (
                  <SelectItem key={b.id} value={String(b.id)}>{b.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.branch_id?.[0] && <p className="text-xs text-destructive">{errors.branch_id[0]}</p>}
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
