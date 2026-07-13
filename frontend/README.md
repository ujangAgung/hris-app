# HRIS Frontend Template

React 18 + Vite + TypeScript, **Zustand** (state management) + **shadcn/ui + Tailwind**
(styling). Sudah terhubung ke backend Laravel yang sudah kamu buat: **Auth Service**,
**Employee (HRM) Service**, **Purchasing Service**.

## Fitur yang sudah jadi

- **Auth**: login, access token + refresh token otomatis (axios interceptor auto-refresh
  saat dapat 401), logout, proteksi route per-role.
- **Employees**: list + filter (cabang, status, search) + paginasi, create/edit, soft
  delete, halaman struktur organisasi (`org-tree`).
- **Branches**: list dengan info hierarki (induk cabang), create/edit lewat dialog.
- **Purchase Orders**: list + filter status, create dengan item dinamis (tambah/hapus
  baris), detail dengan tombol aksi sesuai status & role (submit, approve, reject +
  alasan wajib, receive, cancel).
- Role-aware sidebar & route guard (6 role: `superadmin`, `admin_hrd`, `admin_cabang`,
  `karyawan`, `admin_purchasing`, `staff_purchasing`).

## Setup

```bash
npm install
cp .env.example .env
```

Edit `.env`, isi sesuai URL backend kamu (default mengikuti setup Docker yang sudah
kita buat sebelumnya):

```env
VITE_AUTH_API_URL=http://localhost:8000/api
VITE_HRM_API_URL=http://localhost:8080/api
VITE_PURCHASING_API_URL=http://localhost:8081/api
```

Jalankan:
```bash
npm run dev
```
Buka **http://localhost:5173**.

## Yang PERLU kamu sesuaikan

1. **`src/services/vendorItemService.ts`** — saya asumsikan Purchasing Service kamu
   punya endpoint `GET /vendors` dan `GET /items` untuk dropdown di form Purchase
   Order. Kalau path atau struktur field-nya beda (misal bukan `name` tapi
   `nama_vendor`), tinggal sesuaikan file ini saja — halaman lain tidak perlu diubah.
2. **CORS di backend** — karena frontend (`localhost:5173`) dan backend (`localhost:8000`
   dst) beda origin, pastikan tiap Laravel service kamu sudah setup CORS
   (`config/cors.php`, default Laravel biasanya sudah cukup permisif untuk `/api/*`,
   tapi cek `allowed_origins` kalau masih kena error CORS di browser console).
3. **Halaman edit item PO** — di `PurchaseOrderDetailPage`, saat status masih `draft`
   ada catatan bahwa edit item belum diimplementasi penuh (cuma pesan info). Kamu bisa
   reuse `PurchaseOrderFormPage` dengan menambahkan mode edit (fetch PO by id, prefill
   form, panggil `purchaseOrderService.updateItems()` bukan `.create()`).
4. **Halaman jabatan (Positions) & sub-cabang** — backend kamu sudah punya CRUD
   `positions` dan hierarki `branches`, tapi di template ini saya fokuskan ke 3 modul
   yang kamu minta (Employees, Branches, Purchase Orders). Kalau butuh halaman khusus
   kelola Positions, strukturnya tinggal contek pola `BranchesListPage` +
   `BranchFormDialog`.

## Struktur folder

```
src/
├── components/
│   ├── ui/              <- shadcn primitives (button, input, select, dialog, dst)
│   ├── layout/           <- Sidebar, Header, AppLayout
│   ├── ProtectedRoute.tsx
│   └── StatusBadge.tsx
├── lib/
│   ├── api.ts           <- axios instance + auto-refresh token
│   └── utils.ts         <- cn() helper (shadcn)
├── store/
│   └── authStore.ts     <- Zustand store (user, accessToken, refreshToken)
├── services/            <- 1 file per modul, semua panggilan API lewat sini
├── types/                <- TypeScript types sesuai schema backend
└── pages/
    ├── auth/
    ├── employees/
    ├── branches/
    └── purchase-orders/
```

## Cara kerja auto-refresh token

`src/lib/api.ts` bikin 3 axios instance (`authApi`, `hrmApi`, `purchasingApi`), semuanya:
1. Otomatis nempelin `Authorization: Bearer <access_token>` dari Zustand store.
2. Kalau server balas `401`, otomatis panggil `POST /auth/refresh` pakai refresh token
   yang tersimpan, update token di store, lalu **retry** request yang tadi gagal — user
   tidak perlu login ulang selama refresh token masih valid.
3. Kalau refresh token juga sudah invalid, otomatis `logout()` + redirect ke `/login`.
4. Request yang gagal bersamaan (misal beberapa API call jalan paralel saat access
   token baru saja expired) di-antre, cuma ada 1 kali panggilan refresh — bukan
   banyak refresh call sekaligus.

## Menambah komponen shadcn/ui baru

Karena environment ini tidak selalu punya akses ke registry shadcn (`ui.shadcn.com`),
komponen di `src/components/ui/` ditulis manual berdasarkan source resmi shadcn/ui
(pola yang sama seperti yang sudah ada). Kalau butuh komponen baru (misal `Tabs`,
`Popover`, `Toast` custom), cara termudah: buka https://ui.shadcn.com/docs/components,
copy source code komponennya, taruh di `src/components/ui/<nama>.tsx` — sudah
kompatibel karena `cn()`, Tailwind config, dan CSS variable-nya sudah disiapkan di
template ini.

## Build untuk production

```bash
npm run build
```
Hasilnya di folder `dist/` — bisa di-deploy ke static hosting apa saja (Nginx,
Vercel, Netlify, dll) atau digabung ke dalam container Nginx yang sudah kamu punya.
