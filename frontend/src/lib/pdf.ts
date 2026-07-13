import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { PurchaseOrder } from "@/types";

function formatCurrency(value: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

function formatDate(dateStr: string | null) {
  if (!dateStr) return "-";
  return new Date(dateStr).toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

const STATUS_LABELS: Record<string, string> = {
  draft: "Draft",
  submitted: "Diajukan",
  approved: "Disetujui",
  rejected: "Ditolak",
  received: "Diterima",
  cancelled: "Dibatalkan",
};

/**
 * Generate PDF Purchase Order dan langsung trigger download di browser.
 * Semua data diambil dari object PO yang sudah di-fetch di halaman detail —
 * tidak ada panggilan API tambahan, jadi PDF selalu merefleksikan data yang
 * sedang tampil di layar.
 */
export function exportPurchaseOrderToPdf(po: PurchaseOrder) {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const marginX = 14;
  let cursorY = 18;

  // --- Header ---
  doc.setFontSize(16);
  doc.setFont("helvetica", "bold");
  doc.text("PURCHASE ORDER", marginX, cursorY);

  doc.setFontSize(11);
  doc.setFont("helvetica", "normal");
  doc.text(po.po_number, pageWidth - marginX, cursorY, { align: "right" });

  cursorY += 6;
  doc.setDrawColor(200);
  doc.line(marginX, cursorY, pageWidth - marginX, cursorY);
  cursorY += 8;

  // --- Info dua kolom: Cabang & Vendor ---
  const col2X = pageWidth / 2 + 5;

  doc.setFontSize(9);
  doc.setTextColor(120);
  doc.text("CABANG PENGAJU", marginX, cursorY);
  doc.text("VENDOR", col2X, cursorY);

  doc.setFontSize(11);
  doc.setTextColor(20);
  doc.setFont("helvetica", "bold");
  doc.text(`${po.branch_name} (${po.branch_code})`, marginX, cursorY + 5);
  doc.text(po.vendor?.name ?? `Vendor #${po.vendor_id}`, col2X, cursorY + 5);

  cursorY += 14;

  // --- Info tanggal & status (baris kedua) ---
  const infoRows: [string, string][] = [
    ["Tanggal PO", formatDate(po.tanggal_po)],
    ["Tanggal Dibutuhkan", formatDate(po.tanggal_dibutuhkan)],
    ["Tanggal Pengiriman", formatDate(po.tanggal_pengiriman)],
    ["Status", STATUS_LABELS[po.status] ?? po.status],
  ];

  doc.setFont("helvetica", "normal");
  infoRows.forEach(([label, value], idx) => {
    const x = idx % 2 === 0 ? marginX : col2X;
    const y = cursorY + Math.floor(idx / 2) * 10;
    doc.setFontSize(9);
    doc.setTextColor(120);
    doc.text(label.toUpperCase(), x, y);
    doc.setFontSize(10.5);
    doc.setTextColor(20);
    doc.text(value, x, y + 5);
  });

  cursorY += 26;

  // --- Tabel item ---
  const rows = (po.items ?? []).map((item, idx) => [
    String(idx + 1),
    item.item_name ?? "-",
    `${item.quantity} ${item.unit ?? ""}`.trim(),
    formatCurrency(Number(item.unit_price)),
    formatCurrency(Number(item.subtotal ?? Number(item.quantity) * Number(item.unit_price))),
  ]);

  autoTable(doc, {
    startY: cursorY,
    head: [["No", "Nama Item", "Qty", "Harga Satuan", "Subtotal"]],
    body: rows,
    theme: "grid",
    headStyles: { fillColor: [30, 41, 59], textColor: 255, fontSize: 9 },
    bodyStyles: { fontSize: 9.5 },
    columnStyles: {
      0: { cellWidth: 10, halign: "center" },
      2: { cellWidth: 25, halign: "center" },
      3: { cellWidth: 35, halign: "right" },
      4: { cellWidth: 35, halign: "right" },
    },
    margin: { left: marginX, right: marginX },
  });

  // @ts-expect-error - lastAutoTable ditambahkan oleh plugin jspdf-autotable saat runtime
  cursorY = doc.lastAutoTable.finalY + 8;

  // --- Total ---
  doc.setFontSize(11);
  doc.setFont("helvetica", "bold");
  doc.text("Total", pageWidth - marginX - 45, cursorY);
  doc.text(formatCurrency(Number(po.total_amount)), pageWidth - marginX, cursorY, { align: "right" });
  cursorY += 10;

  // --- Catatan / alasan penolakan ---
  doc.setFont("helvetica", "normal");
  if (po.catatan) {
    doc.setFontSize(9);
    doc.setTextColor(120);
    doc.text("CATATAN", marginX, cursorY);
    doc.setFontSize(10);
    doc.setTextColor(20);
    const catatanLines = doc.splitTextToSize(po.catatan, pageWidth - marginX * 2);
    doc.text(catatanLines, marginX, cursorY + 5);
    cursorY += 5 + catatanLines.length * 5 + 4;
  }

  if (po.status === "rejected" && po.rejection_reason) {
    doc.setFontSize(9);
    doc.setTextColor(180, 40, 40);
    doc.text("ALASAN PENOLAKAN", marginX, cursorY);
    doc.setFontSize(10);
    const reasonLines = doc.splitTextToSize(po.rejection_reason, pageWidth - marginX * 2);
    doc.text(reasonLines, marginX, cursorY + 5);
    cursorY += 5 + reasonLines.length * 5 + 4;
  }

  // --- Tanda tangan ---
  cursorY = Math.max(cursorY + 15, doc.internal.pageSize.getHeight() - 55);
  const signatureWidth = (pageWidth - marginX * 2) / 3;

  const signatures = [
    { label: "Diajukan oleh", name: `User #${po.requested_by}` },
    { label: "Disetujui oleh", name: po.approved_by ? `User #${po.approved_by}` : "-" },
    { label: "Diterima oleh", name: po.status === "received" ? "( _______________ )" : "-" },
  ];

  doc.setTextColor(20);
  signatures.forEach((sig, idx) => {
    const x = marginX + idx * signatureWidth;
    doc.setFontSize(9);
    doc.text(sig.label, x, cursorY);
    doc.line(x, cursorY + 20, x + signatureWidth - 10, cursorY + 20);
    doc.setFontSize(8);
    doc.setTextColor(120);
    doc.text(sig.name, x, cursorY + 25);
    doc.setTextColor(20);
  });

  // --- Footer ---
  doc.setFontSize(8);
  doc.setTextColor(150);
  doc.text(
    `Dicetak pada ${new Date().toLocaleString("id-ID")}`,
    marginX,
    doc.internal.pageSize.getHeight() - 10
  );

  doc.save(`${po.po_number.replace(/\//g, "-")}.pdf`);
}
