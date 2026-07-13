import { useEffect, useState } from "react";
import { Plus, Pencil, Trash2, Loader2, MapPin } from "lucide-react";
import { toast } from "sonner";
import { branchService } from "@/services/branchService";
import { Branch } from "@/types";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { BranchFormDialog } from "./BranchFormDialog";
import { useAuthStore, hasRole } from "@/store/authStore";

export function BranchesListPage() {
  const user = useAuthStore((s) => s.user);
  const canManage = hasRole(user, "superadmin", "admin_hrd");

  const [branches, setBranches] = useState<Branch[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingBranch, setEditingBranch] = useState<Branch | null>(null);

  useEffect(() => {
    loadBranches();
  }, []);

  async function loadBranches() {
    setIsLoading(true);
    try {
      const res = await branchService.list({ per_page: 100 });
      setBranches(res.data);
    } catch {
      toast.error("Gagal memuat data cabang");
    } finally {
      setIsLoading(false);
    }
  }

  function openCreate() {
    setEditingBranch(null);
    setDialogOpen(true);
  }

  function openEdit(branch: Branch) {
    setEditingBranch(branch);
    setDialogOpen(true);
  }

  async function handleDelete(branch: Branch) {
    if (!confirm(`Hapus cabang "${branch.name}"?`)) return;
    try {
      await branchService.remove(branch.id);
      toast.success("Cabang berhasil dihapus");
      loadBranches();
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? "Gagal menghapus cabang");
    }
  }

  function parentName(branch: Branch) {
    if (!branch.parent_id) return null;
    return branches.find((b) => b.id === branch.parent_id)?.name ?? `#${branch.parent_id}`;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Cabang</h1>
          <p className="text-muted-foreground">Kelola data cabang.</p>
        </div>
        {canManage && (
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Tambah Cabang
          </Button>
        )}
      </div>

      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Kode</TableHead>
              <TableHead>Nama</TableHead>
              <TableHead>Induk Cabang</TableHead>
              <TableHead>Status</TableHead>
              {canManage && <TableHead className="text-right">Aksi</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={5} className="h-24 text-center">
                  <Loader2 className="mx-auto h-5 w-5 animate-spin text-muted-foreground" />
                </TableCell>
              </TableRow>
            ) : branches.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">
                  Belum ada data cabang.
                </TableCell>
              </TableRow>
            ) : (
              branches.map((branch) => (
                <TableRow key={branch.id}>
                  <TableCell className="font-mono text-xs">{branch.code}</TableCell>
                  <TableCell className="font-medium">
                    <div className="flex items-center gap-2">
                      <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
                      {branch.name}
                    </div>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {parentName(branch) ?? "-"}
                  </TableCell>
                  <TableCell>
                    <Badge variant={branch.is_active ? "default" : "secondary"}>
                      {branch.is_active ? "Aktif" : "Nonaktif"}
                    </Badge>
                  </TableCell>
                  {canManage && (
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="icon" onClick={() => openEdit(branch)}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => handleDelete(branch)}>
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </TableCell>
                  )}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Card>

      <BranchFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        branch={editingBranch}
        allBranches={branches}
        onSaved={loadBranches}
      />
    </div>
  );
}
