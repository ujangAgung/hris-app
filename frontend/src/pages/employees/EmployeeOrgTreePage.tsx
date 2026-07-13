import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Loader2, ChevronRight, Users } from "lucide-react";
import { toast } from "sonner";
import { employeeService } from "@/services/employeeService";
import { OrgTreeNode, OrgTreeResponse } from "@/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function EmployeeOrgTreePage() {
  const { id } = useParams();
  const [data, setData] = useState<OrgTreeResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    employeeService
      .orgTree(Number(id))
      .then(setData)
      .catch(() => toast.error("Gagal memuat struktur organisasi"))
      .finally(() => setIsLoading(false));
  }, [id]);

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!data) {
    return <p className="text-muted-foreground">Data tidak ditemukan.</p>;
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon" asChild>
          <Link to="/employees">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Struktur Organisasi</h1>
          <p className="text-muted-foreground">
            {data.nama_lengkap} · {data.nomor_induk_karyawan} · {data.position.name}
          </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Rantai Atasan</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap items-center gap-2">
            {/* {data.position.parent_recursive.map((node, idx) => ( */}
              <div className="flex items-center gap-2">
                <PositionPill node={data.position.parent_recursive} />
                {/* {idx < data.position.parent_recursive.length - 1 && ( */}
                  {/* <ChevronRight className="h-4 w-4 text-muted-foreground" /> */}
                {/* )} */}
              </div>
            {/* // ))}/ */}
          </div>
        </CardContent>
      </Card>

      {/* <Card>
        <CardHeader>
          <CardTitle className="text-base">Bawahan</CardTitle>
        </CardHeader>
        <CardContent>
          {data.subordinates.length === 0 ? (
            <p className="text-sm text-muted-foreground">Tidak ada jabatan bawahan.</p>
          ) : (
            <SubordinateTree nodes={data.subordinates} />
          )}
        </CardContent>
      </Card> */}
    </div>
  );
}

function PositionPill({ node, highlight }: { node: OrgTreeNode; highlight?: boolean }) {
  return (
    <div
      className={`rounded-lg border px-3 py-2 text-sm ${
        highlight ? "border-primary bg-primary/5 font-medium" : "bg-card"
      }`}
    >
      <div>{node.name}</div>
      {/* <div className="text-xs text-muted-foreground">
        {node.employees.map((e) => e.nama_lengkap).join(", ") || "Kosong"}
      </div> */}
    </div>
  );
}

function SubordinateTree({ nodes, depth = 0 }: { nodes: OrgTreeNode[]; depth?: number }) {
  return (
    <ul className={depth > 0 ? "ml-6 space-y-2 border-l pl-4" : "space-y-2"}>
      {nodes.map((node) => (
        <li key={node.position_id}>
          <div className="flex items-center gap-2 rounded-md border bg-card px-3 py-2 text-sm">
            <Users className="h-4 w-4 shrink-0 text-muted-foreground" />
            <div>
              <span className="font-medium">{node.name}</span>
              <span className="ml-2 text-xs text-muted-foreground">
                {node.employees.map((e) => e.nama_lengkap).join(", ") || "Kosong"}
              </span>
            </div>
          </div>
          {node.subordinates && node.subordinates.length > 0 && (
            <SubordinateTree nodes={node.subordinates} depth={depth + 1} />
          )}
        </li>
      ))}
    </ul>
  );
}
