# HRIS — Human Resource & Purchasing Information System

Sistem HRIS berbasis arsitektur microservice: autentikasi terpusat, manajemen data
karyawan/cabang/jabatan, dan alur purchase order — dengan frontend React terpisah
yang mengonsumsi ketiga service tersebut lewat REST API.

## Arsitektur

```
┌─────────────┐
│  Frontend    │  React + Vite + Zustand + shadcn/ui
│ (port 5173)  │
└──────┬───────┘
       │ REST API (JWT Bearer token)
       │
   ┌───┴────────────────┬─────────────────────┐
   ▼                     ▼                     ▼
┌──────────────┐  ┌──────────────────┐  ┌──────────────────────┐
│ Auth Service  │  │ Employee Service  │  │ Purchasing Service    │
│ (db_auth)     │  │ (db_hrm)          │  │ (db_purchasing)       │
│ port 6100     │  │ port 6101         │  │ port 6102             │
└──────┬────────┘  └────────┬──────────┘  └───────────┬───────────┘
       │                     │                          │
       ▼                     ▼                          ▼
  mysql-app1             mysql-app2                 mysql-app3
  (port 8001)             (port 8002)                (port 8003)
```

- **Auth Service** — login, JWT access + refresh token, manajemen user (CRUD, khusus superadmin).
- **Employee Service** — CRUD karyawan (soft delete), cabang (hierarki), jabatan (hierarki), struktur organisasi.
- **Purchasing Service** — alur purchase order lengkap (draft → submit → approve/reject → receive/cancel), validasi cabang ke Employee Service.
- **Frontend** — dashboard React yang mengonsumsi ketiga service di atas, role-aware (6 role: `superadmin`, `admin_hrd`, `admin_cabang`, `karyawan`, `admin_purchasing`, `staff_purchasing`).

Setiap backend service punya database MySQL sendiri (isolasi penuh, sesuai prinsip
microservice) dan saling berkomunikasi lewat HTTP — bukan berbagi database.

## Struktur repo (monorepo)

```
.
├── auth-service/          # Laravel — db_auth
├── employee-service/      # Laravel — db_hrm
├── purchasing-service/    # Laravel — db_purchasing
├── frontend/              # React + Vite
├── compose.yaml           # Orkestrasi lengkap (semua service + frontend)
└── README.md
```

> **Catatan:** kalau di repo kamu masih ada file `compose.yaml_mysql` atau
> `compose.yaml_tanpa_fe`, itu variasi/draft compose file dari proses development —
> pastikan cuma **satu** file bernama persis `compose.yaml` yang jadi sumber kebenaran
> sebelum push, supaya orang lain yang clone tidak bingung file mana yang dipakai.
> Hapus atau pindahkan yang tidak terpakai ke folder `docs/` / `_archive/`, atau
> beri nama jelas (`compose.dev.yaml`, dst) dan jalankan eksplisit dengan
> `docker compose -f <nama-file> up`.

## Prasyarat

Pastikan sudah terinstall di komputer kamu:

| Tool | Versi minimal | Cek dengan |
|---|---|---|
| Docker Desktop | Terbaru, WSL2 backend (Windows) | `docker --version` |
| Docker Compose | v2 (bawaan Docker Desktop) | `docker compose version` |
| Git | — | `git --version` |
| Node.js *(opsional, cuma kalau mau jalanin frontend di luar Docker)* | 20.18.0 | `node -v` |

Kamu **tidak perlu** install PHP, Composer, atau MySQL secara lokal — semuanya
jalan di dalam container.

## Instalasi & Menjalankan

### 1. Clone repo

```bash
git clone <url-repo-kamu>.git hris
cd hris
```

### 2. Siapkan file `.env` di setiap service

Repo ini **tidak** menyertakan file `.env` asli (biasanya di-`.gitignore`, karena
berisi kredensial). Salin dari contoh yang tersedia di masing-masing folder:

```bash
cp auth-service/.env.example auth-service/.env
cp employee-service/.env.example employee-service/.env
cp purchasing-service/.env.example purchasing-service/.env
cp frontend/.env.example frontend/.env
```

Kalau salah satu service belum punya `.env.example`, buat manual mengikuti
tabel environment variable di bagian bawah README ini.

### 3. Jalankan seluruh stack

```bash
docker compose up -d --build
```

Perintah ini menyalakan **10 container**: 3 MySQL, 3 backend Laravel (app + Nginx
masing-masing), dan 1 frontend React. Tunggu sampai semua MySQL lolos healthcheck
(biasanya 15-30 detik) sebelum lanjut ke langkah berikutnya.

Cek status semua container:
```bash
docker compose ps
```

### 4. Setup awal tiap backend service (sekali saja)

```bash
docker compose exec auth-app php artisan key:generate
docker compose exec auth-app php artisan migrate

docker compose exec employee-app php artisan key:generate
docker compose exec employee-app php artisan migrate

docker compose exec purchasing-app php artisan key:generate
docker compose exec purchasing-app php artisan migrate
```

### 5. Buat akun superadmin pertama

```bash
docker compose exec auth-app php artisan tinker
```
```php
\App\Models\User::create([
    'name' => 'Super Admin',
    'email' => 'superadmin@example.com',
    'password' => bcrypt('password123'),
    'role' => 'superadmin',
    'branch_id' => null,
    'is_active' => true,
]);
```

### 6. Akses aplikasi

| Layanan | URL |
|---|---|
| **Frontend** | http://localhost:5173 |
| Auth Service (API) | http://localhost:6100/api |
| Employee Service (API) | http://localhost:6101/api |
| Purchasing Service (API) | http://localhost:6102/api |
| MySQL Auth (DBeaver/TablePlus) | `127.0.0.1:8001` |
| MySQL Employee (DBeaver/TablePlus) | `127.0.0.1:8002` |
| MySQL Purchasing (DBeaver/TablePlus) | `127.0.0.1:8003` |

Login di frontend pakai akun superadmin yang dibuat di langkah 5.

## Environment Variable Penting

**`auth-service/.env`**
```env
DB_CONNECTION=mysql
DB_HOST=mysql-app1
DB_PORT=3306
DB_DATABASE=db_auth
DB_USERNAME=root
DB_PASSWORD=root
JWT_SECRET=          # diisi otomatis oleh `php artisan jwt:secret`
```

**`employee-service/.env`**
```env
DB_CONNECTION=mysql
DB_HOST=mysql-app2
DB_PORT=3306
DB_DATABASE=db_hrm
DB_USERNAME=root
DB_PASSWORD=root
AUTH_SERVICE_BASE_URL=http://auth-nginx/api
```

**`purchasing-service/.env`**
```env
DB_CONNECTION=mysql
DB_HOST=mysql-app3
DB_PORT=3306
DB_DATABASE=db_purchasing
DB_USERNAME=root
DB_PASSWORD=root
AUTH_SERVICE_BASE_URL=http://auth-nginx/api
HRM_SERVICE_BASE_URL=http://employee-nginx/api
```

**`frontend/.env`**
```env
VITE_AUTH_API_URL=http://localhost:6100/api
VITE_HRM_API_URL=http://localhost:6101/api
VITE_PURCHASING_API_URL=http://localhost:6102/api
```

> **Kenapa `DB_HOST` beda dengan `VITE_..._API_URL`?** Backend saling panggil
> **dari dalam Docker network**, jadi pakai nama service (`mysql-app1`,
> `auth-nginx`, dst). Frontend jalan di **browser pengguna** (luar Docker), jadi
> harus pakai `localhost` + port yang di-*publish* ke host.

## Perintah harian

```bash
docker compose up -d              # nyalakan semua service
docker compose down                # matikan semua (data MySQL tetap aman di volume)
docker compose logs -f auth-app    # lihat log salah satu service real-time
docker compose restart frontend    # restart 1 service tanpa ganggu yang lain
docker compose exec auth-app bash  # masuk shell ke dalam container
```

## Troubleshooting

| Gejala | Kemungkinan penyebab |
|---|---|
| `Connection refused` ke database | `DB_HOST` di `.env` salah (harus nama service `mysql-app1`/`2`/`3`, bukan `127.0.0.1`), atau `DB_PORT` diisi port host (`8001` dst) padahal harus tetap `3306` |
| Service A gagal manggil Service B | `..._SERVICE_BASE_URL` harus pakai nama **nginx service** (`http://auth-nginx/api`), bukan `localhost` |
| Frontend kena CORS error di browser console | Cek `config/cors.php` di tiap Laravel service, pastikan origin `http://localhost:5173` diizinkan |
| `could not find driver` saat migrate | Rebuild image: `docker compose up -d --build <service>-app` |
| Port bentrok di laptop kamu | Ganti mapping port kiri di `compose.yaml`, misal `"6100:80"` jadi `"6110:80"` |
| Edit code frontend tidak ke-refresh | Pastikan `vite.config.ts` punya `watch.usePolling: true` dan env `CHOKIDAR_USEPOLLING=true` di compose |
| `docker compose up` gagal, Docker Desktop error pipe/engine | Pastikan Docker Desktop benar-benar running (ikon whale di tray sudah hijau/"Engine running") |

## Kontribusi / Development

- Semua service pakai bind mount (`volumes`), jadi perubahan kode langsung
  ter-refresh tanpa perlu rebuild image — kecuali kalau kamu ubah `Dockerfile`,
  `composer.json` (butuh `composer install`), atau `package.json` (butuh `npm install`).
- Jalankan migration baru dengan `docker compose exec <service>-app php artisan migrate`.
- Untuk menambah dependency PHP/JS baru, masuk ke container dulu (`docker compose exec
  <service>-app bash`) baru jalankan `composer require ...` / `npm install ...`, supaya
  konsisten dengan environment container (bukan environment lokal kamu).

## Lisensi

Laravel + React + Zustand + MySql + Docker
