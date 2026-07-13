import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Search, Trash2, RotateCcw, Network, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { employeeService } from "@/services/employeeService";
import { branchService } from "@/services/branchService";
import { Employee, EmployeeStatus, Branch } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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

const STATUS_OPTIONS: { value: EmployeeStatus | "all"; label: string }[] = [
  { value: "all", label: "Semua Status" },
  { value: "aktif", label: "Aktif" },
  { value: "nonaktif", label: "Nonaktif" },
  { value: "kontrak_berakhir", label: "Kontrak Berakhir" },
];

export function EmployeesListPage() {
  const user = useAuthStore((s) => s.user);
  const canManage = hasRole(user, "superadmin", "admin_hrd");

  const [employees, setEmployees] = useState<Employee[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<string>("all");
  const [branchId, setBranchId] = useState<string>("all");
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);

  useEffect(() => {
    branchService.list({ per_page: 100, is_active: true }).then((res) => {
      setBranches(res.data);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    loadEmployees();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, status, branchId]);

  async function loadEmployees() {
    setIsLoading(true);
    try {
      const res = await employeeService.list({
        page,
        per_page: 15,
        search: search || undefined,
        status: status !== "all" ? (status as EmployeeStatus) : undefined,
        branch_id: branchId !== "all" ? Number(branchId) : undefined,
      });
      setEmployees(res.data);
      setLastPage(res.last_page);
    } catch (err) {
      toast.error("Gagal memuat data karyawan");
    } finally {
      setIsLoading(false);
    }
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPage(1);
    loadEmployees();
  }

  async function handleDelete(employee: Employee) {
    if (!confirm(`Nonaktifkan & hapus karyawan "${employee.nama_lengkap}"?`)) return;
    try {
      await employeeService.remove(employee.id);
      toast.success("Karyawan berhasil dihapus");
      loadEmployees();
    } catch {
      toast.error("Gagal menghapus karyawan");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Karyawan</h1>
          <p className="text-muted-foreground">Kelola data karyawan di seluruh cabang.</p>
        </div>
        {canManage && (
          <Button asChild>
            <Link to="/employees/new">
              <Plus className="h-4 w-4" />
              Tambah Karyawan
            </Link>
          </Button>
        )}
      </div>

      <Card className="p-4">
        <div className="flex flex-col gap-3 sm:flex-row">
          <form onSubmit={handleSearchSubmit} className="flex flex-1 gap-2">
            <Input
              placeholder="Cari nama atau NIK..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <Button type="submit" variant="secondary" size="icon">
              <Search className="h-4 w-4" />
            </Button>
          </form>

          <Select value={status} onValueChange={(v) => { setStatus(v); setPage(1); }}>
            <SelectTrigger className="w-full sm:w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STATUS_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={branchId} onValueChange={(v) => { setBranchId(v); setPage(1); }}>
            <SelectTrigger className="w-full sm:w-48">
              <SelectValue placeholder="Semua Cabang" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua Cabang</SelectItem>
              {branches.map((b) => (
                <SelectItem key={b.id} value={String(b.id)}>
                  {b.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </Card>

      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>NIK</TableHead>
              <TableHead>Nama Lengkap</TableHead>
              <TableHead>Cabang</TableHead>
              <TableHead>Jabatan</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={6} className="h-24 text-center">
                  <Loader2 className="mx-auto h-5 w-5 animate-spin text-muted-foreground" />
                </TableCell>
              </TableRow>
            ) : employees.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                  Belum ada data karyawan.
                </TableCell>
              </TableRow>
            ) : (
              employees.map((emp) => (
                <TableRow key={emp.id}>
                  <TableCell className="font-mono text-xs">{emp.nomor_induk_karyawan}</TableCell>
                  <TableCell className="font-medium">{emp.nama_lengkap}</TableCell>
                  <TableCell>{emp.branch?.name ?? "-"}</TableCell>
                  <TableCell>{emp.position?.name ?? "-"}</TableCell>
                  <TableCell>
                    <StatusBadge status={emp.status} />
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="icon" title="Struktur organisasi" asChild>
                        <Link to={`/employees/${emp.id}/org-tree`}>
                          <Network className="h-4 w-4" />
                        </Link>
                      </Button>
                      {canManage && (
                        <>
                          <Button variant="ghost" size="sm" asChild>
                            <Link to={`/employees/${emp.id}/edit`}>Edit</Link>
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Hapus (soft delete)"
                            onClick={() => handleDelete(emp)}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Card>

      {lastPage > 1 && (
        <div className="flex items-center justify-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
          >
            Sebelumnya
          </Button>
          <span className="text-sm text-muted-foreground">
            Halaman {page} dari {lastPage}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= lastPage}
            onClick={() => setPage((p) => p + 1)}
          >
            Selanjutnya
          </Button>
        </div>
      )}
    </div>
  );
}
