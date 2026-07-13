import { FormEvent, useEffect, useState } from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { branchService } from "@/services/branchService";
import { positionService } from "@/services/positionService";
import { Branch } from "@/types";
import { Position } from "@/types"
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

interface PositionFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  position: Position | null; // null = mode create
  allPositions: Position[];
  allBranches: Branch[] | null;
  onSaved: () => void;
}

export function PositionFormDialog({
  open,
  onOpenChange,
  position,
  allPositions,
  onSaved,
}: PositionFormDialogProps) {
  const isEdit = Boolean(position);
  const [name, setName] = useState("");
  const [level, setLevel] = useState<number | null>(null);
  const [division, setDivision] = useState("");
  const [parentId, setParentId] = useState<string>("none");
  const [branchId, setBranchId] = useState<string>("none");
  const [isSaving, setIsSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [branches, setBranches] = useState<Branch[]>([]);

  useEffect(() => {
    branchService.list({ per_page: 100, is_active: true }).then((res) => setBranches(res.data));

    if (open) {
      setName(position?.name ?? "");
      setLevel(position?.level ? Number(position.level) : null);
      setDivision(position?.division ?? "");
      setParentId(position?.parent_position_id ? String(position.parent_position_id) : "none");
      setBranchId(position?.branch_id ? String(position.branch_id) : "none");
      setErrors({});
    }
  }, [open, position]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setIsSaving(true);
    setErrors({});

    const payload = {
      name,
      level: Number(level) || 1,
      division: division || null,
      parent_position_id: parentId !== "none" ? Number(parentId) : null,
      branch_id: branchId !== "none" ? Number(branchId) : null,
    };

    try {
      if (isEdit && position) {
        await positionService.update(position.id, payload);
        toast.success("Jabatan berhasil diperbarui");
      } else {
        await positionService.create(payload);
        toast.success("Jabatan berhasil dibuat");
      }
      onOpenChange(false);
      onSaved();
    } catch (err: any) {
      if (err?.response?.status === 422) {
        setErrors(err.response.data.errors ?? {});
      } else {
        toast.error("Gagal menyimpan jabatan");
      }
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit Jabatan" : "Tambah Jabatan"}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label>Nama Jabatan</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} required />
            {errors.name?.[0] && <p className="text-xs text-destructive">{errors.name[0]}</p>}
          </div>

          <div className="space-y-2">
            <Label>Level Jabatan</Label>
            <Input
              type="number"
              value={level}
              onChange={(e) => setLevel(e.target.valueAsNumber)}
              placeholder="1=Staff, 2=Supervisor, 3=Manager, 4=Direktur"
              min={1}
              max={4}
              required
            />
            {errors.level?.[0] && <p className="text-xs text-destructive">{errors.level[0]}</p>}
          </div>

          <div className="space-y-2">
            <Label>Induk Jabatan</Label>
            <Select value={parentId} onValueChange={setParentId}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Tidak ada (jabatan utama)</SelectItem>
                {allPositions
                  .filter((b) => !position || b.id !== position.id)
                  .map((b) => (
                    <SelectItem key={b.id} value={String(b.id)}>{b.name}</SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
                <Label>Cabang</Label>
                <Select value={branchId} onValueChange={setBranchId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Pilih cabang" />
                  </SelectTrigger>
                  <SelectContent>
                    {branches.map((b) => (
                      <SelectItem key={b.id} value={String(b.id)}>{b.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.branch_id?.[0] && <p className="text-xs text-destructive">{errors.branch_id[0]}</p>}
              </div>

          <div className="space-y-2">
            <Label>Divisi</Label>
            <Textarea value={division} onChange={(e) => setDivision(e.target.value)} />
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
