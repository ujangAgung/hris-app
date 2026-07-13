import { FormEvent, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { Loader2, ArrowLeft } from "lucide-react";
import { employeeService } from "@/services/employeeService";
import { branchService } from "@/services/branchService";
import { positionService } from "@/services/positionService";
import { Branch, EmployeeStatus, Position } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Link } from "react-router-dom";

interface FormState {
  // user_id: string;
  nama_lengkap: string;
  // nomor_induk_karyawan: string;
  alamat: string;
  branch_id: string;
  position_id: string;
  tanggal_gabung: string;
  tanggal_mulai_kontrak: string;
  tanggal_akhir_kontrak: string;
  status: EmployeeStatus;
}

const EMPTY_FORM: FormState = {
  // user_id: "",
  nama_lengkap: "",
  // nomor_induk_karyawan: "",
  alamat: "",
  branch_id: "",
  position_id: "",
  tanggal_gabung: "",
  tanggal_mulai_kontrak: "",
  tanggal_akhir_kontrak: "",
  status: "aktif",
};

export function EmployeeFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [positions, setPositions] = useState<Position[]>([]);
  const [isLoading, setIsLoading] = useState(isEdit);
  const [isSaving, setIsSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string[]>>({});

  useEffect(() => {
    branchService.list({ per_page: 100, is_active: true }).then((res) => setBranches(res.data));
  }, []);

  useEffect(() => {
    if (form.branch_id) {
      positionService.list({ branch_id: Number(form.branch_id), per_page: 100 }).then((res) => setPositions(res.data));
    } else {
      setPositions([]);
    }
  }, [form.branch_id]);

  useEffect(() => {
    if (!isEdit) return;
    employeeService.get(Number(id)).then((emp) => {
      setForm({
        // user_id: String(emp.user_id),
        nama_lengkap: emp.nama_lengkap,
        // nomor_induk_karyawan: emp.nomor_induk_karyawan,
        alamat: emp.alamat ?? "",
        branch_id: String(emp.branch_id),
        position_id: String(emp.position_id),
        tanggal_gabung: emp.tanggal_gabung?.slice(0, 10) ?? "",
        tanggal_mulai_kontrak: emp.tanggal_mulai_kontrak?.slice(0, 10) ?? "",
        tanggal_akhir_kontrak: emp.tanggal_akhir_kontrak?.slice(0, 10) ?? "",
        status: emp.status,
      });
      setIsLoading(false);
    }).catch(() => {
      toast.error("Gagal memuat data karyawan");
      setIsLoading(false);
    });
  }, [id, isEdit]);

  function updateField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrors({});
    setIsSaving(true);

    const payload = {
      // user_id: form.user_id ? Number(form.user_id) : undefined,
      nama_lengkap: form.nama_lengkap,
      // nomor_induk_karyawan: form.nomor_induk_karyawan,
      alamat: form.alamat || null,
      branch_id: Number(form.branch_id),
      position_id: Number(form.position_id),
      tanggal_gabung: form.tanggal_gabung,
      tanggal_mulai_kontrak: form.tanggal_mulai_kontrak,
      tanggal_akhir_kontrak: form.tanggal_akhir_kontrak || null,
      status: form.status,
    };

    try {
      if (isEdit) {
        await employeeService.update(Number(id), payload);
        toast.success("Data karyawan berhasil diperbarui");
      } else {
        await employeeService.create(payload as any);
        toast.success("Karyawan berhasil ditambahkan");
      }
      navigate("/employees");
    } catch (err: any) {
      if (err?.response?.status === 422) {
        setErrors(err.response.data.errors ?? {});
        toast.error("Periksa kembali form, ada data yang tidak valid");
      } else {
        toast.error("Gagal menyimpan data karyawan");
      }
    } finally {
      setIsSaving(false);
    }
  }

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon" asChild>
          <Link to="/employees">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <h1 className="text-2xl font-semibold tracking-tight">
          {isEdit ? "Edit Karyawan" : "Tambah Karyawan"}
        </h1>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Informasi Karyawan</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* {!isEdit && (
              <Field label="User ID (referensi db_auth.users)" error={errors.user_id}>
                <Input
                  type="number"
                  value={form.user_id}
                  onChange={(e) => updateField("user_id", e.target.value)}
                  required
                />
              </Field>
            )} */}

            <Field label="Nama Lengkap" error={errors.nama_lengkap}>
              <Input
                value={form.nama_lengkap}
                onChange={(e) => updateField("nama_lengkap", e.target.value)}
                required
              />
            </Field>

            {/* <Field label="Nomor Induk Karyawan (format: YYYY.MM.XXXXX)" error={errors.nomor_induk_karyawan}>
              <Input
                value={form.nomor_induk_karyawan}
                onChange={(e) => updateField("nomor_induk_karyawan", e.target.value)}
                placeholder="2026.07.00001"
                required
              />
            </Field> */}

            <Field label="Alamat" error={errors.alamat}>
              <Textarea
                value={form.alamat}
                onChange={(e) => updateField("alamat", e.target.value)}
              />
            </Field>

            <div className="grid grid-cols-2 gap-4">
              <Field label="Cabang" error={errors.branch_id}>
                <Select value={form.branch_id} onValueChange={(v) => { updateField("branch_id", v); updateField("position_id", ""); }}>
                  <SelectTrigger>
                    <SelectValue placeholder="Pilih cabang" />
                  </SelectTrigger>
                  <SelectContent>
                    {branches.map((b) => (
                      <SelectItem key={b.id} value={String(b.id)}>{b.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>

              <Field label="Jabatan" error={errors.position_id}>
                <Select value={form.position_id} onValueChange={(v) => updateField("position_id", v)} disabled={!form.branch_id}>
                  <SelectTrigger>
                    <SelectValue placeholder="Pilih jabatan" />
                  </SelectTrigger>
                  <SelectContent>
                    {positions.map((p) => (
                      <SelectItem key={p.id} value={String(p.id)}>{p.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <Field label="Tanggal Gabung" error={errors.tanggal_gabung}>
                <Input
                  type="date"
                  value={form.tanggal_gabung}
                  onChange={(e) => updateField("tanggal_gabung", e.target.value)}
                  required
                />
              </Field>
              <Field label="Tanggal Mulai Kontrak" error={errors.tanggal_mulai_kontrak}>
                <Input
                  type="date"
                  value={form.tanggal_mulai_kontrak}
                  onChange={(e) => updateField("tanggal_mulai_kontrak", e.target.value)}
                  required
                />
              </Field>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <Field label="Tanggal Akhir Kontrak (kosongkan jika tetap)" error={errors.tanggal_akhir_kontrak}>
                <Input
                  type="date"
                  value={form.tanggal_akhir_kontrak}
                  onChange={(e) => updateField("tanggal_akhir_kontrak", e.target.value)}
                />
              </Field>
              <Field label="Status" error={errors.status}>
                <Select value={form.status} onValueChange={(v) => updateField("status", v as EmployeeStatus)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="aktif">Aktif</SelectItem>
                    <SelectItem value="nonaktif">Nonaktif</SelectItem>
                    <SelectItem value="kontrak_berakhir">Kontrak Berakhir</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => navigate("/employees")}>
                Batal
              </Button>
              <Button type="submit" disabled={isSaving}>
                {isSaving && <Loader2 className="h-4 w-4 animate-spin" />}
                Simpan
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string[];
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      {children}
      {error?.[0] && <p className="text-xs text-destructive">{error[0]}</p>}
    </div>
  );
}
