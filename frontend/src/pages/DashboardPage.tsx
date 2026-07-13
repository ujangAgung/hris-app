import { useEffect, useState } from "react";
import { Users, Building2, ShoppingCart, Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuthStore, hasRole } from "@/store/authStore";
import { employeeService } from "@/services/employeeService";
import { branchService } from "@/services/branchService";
import { purchaseOrderService } from "@/services/purchaseOrderService";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { EmployeeContractAlmostUp } from "@/types";

interface Summary {
  employees: number | null;
  branches: number | null;
  pendingPOs: number | null;
  endContract: Array<EmployeeContractAlmostUp> | null;
}

export function DashboardPage() {
  const user = useAuthStore((s) => s.user);
  const [summary, setSummary] = useState<Summary>({
    employees: null,
    branches: null,
    pendingPOs: null,
    endContract: null,
  });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadSummary() {
      setIsLoading(true);
      try {
        const requests: Promise<void>[] = [];
        const result: Summary = { employees: null, branches: null, pendingPOs: null, endContract: null };

        if (hasRole(user, "superadmin", "admin_hrd", "admin_cabang")) {
          requests.push(
            employeeService
              .list({ per_page: 1, status: "aktif" })
              .then((res) => {
                result.employees = res.total;
              })
              .catch(() => {})
          );
        }

        if (hasRole(user, "superadmin", "admin_hrd")) {
          requests.push(
            branchService
              .list({ per_page: 1, is_active: true })
              .then((res) => {
                result.branches = res.total;
              })
              .catch(() => {})
          );

          requests.push(
            employeeService
              .contractAlmostUp()
              .then((res) => {
                result.endContract = res;
              })
              .catch(() => {})
          );
        }

        if (
          hasRole(
            user,
            "superadmin",
            "admin_cabang",
            "admin_purchasing",
            "staff_purchasing"
          )
        ) {
          requests.push(
            purchaseOrderService
              .list({ status: "submitted", per_page: 1 })
              .then((res) => {
                result.pendingPOs = res.total;
              })
              .catch(() => {})
          );
        }

        await Promise.all(requests);
        setSummary(result);
      } finally {
        setIsLoading(false);
      }
    }

    loadSummary();
  }, [user]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground">
          Selamat datang kembali, {user?.name}.
        </p>
      </div>

      <div className="grid gap-4 grid-cols-2">
        {summary.employees !== null || hasRole(user, "superadmin", "admin_hrd", "admin_cabang") ? (
          <SummaryCard
            title="Karyawan Aktif"
            icon={Users}
            value={summary.employees}
            isLoading={isLoading}
          />
        ) : null}

        {hasRole(user, "superadmin", "admin_hrd") && (
          <SummaryCard
            title="Cabang Aktif"
            icon={Building2}
            value={summary.branches}
            isLoading={isLoading}
          />
        )}
      </div>
      <div>
        {hasRole(user, "superadmin", "admin_hrd") && (
          <Card>
            <p className="text-muted-foreground mb-5 ml-2">
              Data User habis kontrak dalam 30 hari.
            </p>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>NIK</TableHead>
                  <TableHead>Nama Lengkap</TableHead>
                  <TableHead>Cabang</TableHead>
                  <TableHead>Jabatan</TableHead>
                  <TableHead>Sisa Hari</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="h-24 text-center">
                      <Loader2 className="mx-auto h-5 w-5 animate-spin text-muted-foreground" />
                    </TableCell>
                  </TableRow>
                ) : summary.endContract.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                      Belum ada data karyawan.
                    </TableCell>
                  </TableRow>
                ) : (
                  summary.endContract.map((emp) => (
                    <TableRow key={emp.id}>
                      <TableCell className="font-mono text-xs">{emp.nomor_induk_karyawan}</TableCell>
                      <TableCell className="font-medium">{emp.nama_lengkap}</TableCell>
                      <TableCell>{emp.branch?.name ?? "-"}</TableCell>
                      <TableCell>{emp.position?.name ?? "-"}</TableCell>
                      <TableCell>{emp.sisa_hari ?? "-"}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </Card>
        )}
      </div>
    </div>
  );
}

function SummaryCard({
  title,
  icon: Icon,
  value,
  isLoading,
}: {
  title: string;
  icon: React.ElementType;
  value: number | null;
  isLoading: boolean;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        ) : (
          <div className="text-2xl font-bold">{value ?? "-"}</div>
        )}
      </CardContent>
    </Card>
  );
}
