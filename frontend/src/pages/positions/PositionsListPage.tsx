import { useEffect, useState } from "react";
import { Plus, Pencil, Trash2, Loader2, MapPin } from "lucide-react";
import { toast } from "sonner";
import { positionService } from "@/services/positionService";
import { Position } from "@/types";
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
import { PositionFormDialog } from "./PositionFormDialog";
import { useAuthStore, hasRole } from "@/store/authStore";

export function PositionsListPage() {
  const user = useAuthStore((s) => s.user);
  const canManage = hasRole(user, "superadmin", "admin_hrd");

  const [positions, setPositions] = useState<Position[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingPosition, setEditingPosition] = useState<Position | null>(null);

  useEffect(() => {
    loadPositions();
  }, []);

  async function loadPositions() {
    setIsLoading(true);
    try {
      const res = await positionService.list({ per_page: 100 });
      setPositions(res.data);
    } catch {
      toast.error("Gagal memuat data jabatan");
    } finally {
      setIsLoading(false);
    }
  }

  function openCreate() {
    setEditingPosition(null);
    setDialogOpen(true);
  }

  function openEdit(position: Position) {
    setEditingPosition(position);
    setDialogOpen(true);
  }

  async function handleDelete(position: Position) {
    if (!confirm(`Hapus jabatan "${position.name}"?`)) return;
    try {
      await positionService.remove(position.id);
      toast.success("Jabatan berhasil dihapus");
      loadPositions();
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? "Gagal menghapus jabatan");
    }
  }

  function parentName(position: Position) {
    if (!position.parent_position_id) return null;
    return positions.find((b) => b.id === position.parent_position_id)?.name ?? `#${position.parent_position_id}`;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Jabatan</h1>
          <p className="text-muted-foreground">Kelola data jabatan.</p>
        </div>
        {canManage && (
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Tambah Jabatan
          </Button>
        )}
      </div>

      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nama</TableHead>
              <TableHead>Level</TableHead>
              <TableHead>Induk Jabatan</TableHead>
              <TableHead>Cabang</TableHead>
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
            ) : positions.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">
                  Belum ada data Jabatan.
                </TableCell>
              </TableRow>
            ) : (
              positions.map((position) => (
                <TableRow key={position.id}>
                  <TableCell className="font-medium">
                    <div className="flex items-center gap-2">
                      <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
                      {position.name}
                    </div>
                  </TableCell>
                  <TableCell className="font-mono text-xs">{position.level}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {parentName(position) ?? "-"}
                  </TableCell>
                  <TableCell>
                    {/* <Badge variant={position.is_active ? "default" : "secondary"}>
                      {position.is_active ? "Aktif" : "Nonaktif"}
                    </Badge> */}
                    {position.branch?.name ?? "-"}
                  </TableCell>
                  {canManage && (
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="icon" onClick={() => openEdit(position)}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => handleDelete(position)}>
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

      <PositionFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        position={editingPosition}
        allPositions={positions}
        onSaved={loadPositions}
        allBranches={null}
      />
    </div>
  );
}
