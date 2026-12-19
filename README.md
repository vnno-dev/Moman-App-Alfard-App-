# Moman App

Aplikasi web pencatat keuangan pribadi **local-first** yang cepat (3 klik untuk 1 transaksi), responsif untuk HP maupun desktop, dan dirancang modular agar siap dimigrasi ke arsitektur **AWS** (Aurora PostgreSQL, DynamoDB, API Gateway/Lambda, Cognito, S3/CloudFront, SES).

## Struktur Proyek

```text
alfardWeb/
├── docker-compose.yml       # PostgreSQL 16 lokal
├── .env.example             # Env PostgreSQL Docker
├── package.json             # Script pembantu monorepo
├── server/                  # Express.js + Drizzle ORM + Better Auth + Zod + Swagger
└── Moman_App/               # React + Vite + TailwindCSS + IndexedDB + Recharts
```

## Menjalankan di Localhost

### 1. Jalankan PostgreSQL Lokal
Dengan Docker Compose:
```bash
cp .env.example .env
docker compose up -d
```
Atau gunakan PostgreSQL lokal pada port `5432` dengan database `moman_db`.

### 2. Setup & Jalankan Backend (`server/`)
```bash
cd server
cp .env.example .env   # Pastikan DATABASE_URL & BETTER_AUTH_SECRET sudah sesuai
npm install
npm run db:migrate     # Membuat seluruh tabel PostgreSQL & seed kategori bawaan
npm run dev            # Berjalan di http://localhost:4000
```
Dokumentasi Swagger UI tersedia di `http://localhost:4000/api-docs`.

### 3. Setup & Jalankan Frontend (`Moman_App/`)
```bash
cd Moman_App
cp .env.example .env   # Pastikan VITE_API_BASE_URL=http://localhost:4000
npm install
npm run dev            # Berjalan di http://localhost:5173
```

## Fitur Utama (Fase 1–5)
- **Fase 1 (Catat):** Input cepat pengeluaran & pemasukan dengan nominal tombol cepat, format Rupiah otomatis (`50.000`), grid ikon kategori, serta ringkasan hari ini. Bekerja penuh dalam mode tamu (IndexedDB).
- **Fase 2 (Riwayat & Kategori):** Daftar transaksi dikelompokkan per tanggal dengan subtotal harian, pencarian, filter (jenis/kategori/tanggal), edit & hapus dengan konfirmasi, serta kelola kategori kustom (ikon Lucide + warna hex + arsip).
- **Fase 3 (Analisis & Rekap):** Pemilih bulan, rekap masuk/keluar/sisa, peringatan boncos oranye (`≥ 80%`) dan merah (`> 100%`), serta 3 grafik Recharts (Donut per kategori, Tren harian, Pemasukan vs Pengeluaran).
- **Fase 4 (Auth & Sinkronisasi):** Daftar, login, logout, dan reset password (Better Auth; token/tautan reset dicetak ke log server saat dev), migrasi otomatis data tamu ke server, serta antrian offline idempotent (`clientId` UUID v4).
- **Fase 5 (Pengaturan):** Edit profil, batas pengeluaran harian/bulanan dengan progress bar pengingat, dan ekspor CSV (UTF-8 BOM) rapi di Excel.
