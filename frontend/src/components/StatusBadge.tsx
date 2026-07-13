import { cn } from "@/lib/utils";

const LABELS: Record<string, string> = {
  draft: "Draft",
  submitted: "Diajukan",
  approved: "Disetujui",
  rejected: "Ditolak",
  received: "Diterima",
  cancelled: "Dibatalkan",
  aktif: "Aktif",
  nonaktif: "Nonaktif",
  kontrak_berakhir: "Kontrak Berakhir",
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
        `status-${status}`
      )}
    >
      {LABELS[status] ?? status}
    </span>
  );
}
