# Catatan Teknis EWS

## Stack dan struktur

- Backend: Node.js, Express, TypeScript, PostgreSQL (`pg`), JWT, Zod, PDFKit.
- Frontend: React, Vite, Tailwind CSS, Recharts, Lucide.
- `src/server.ts`: membuka koneksi PostgreSQL, mengaktifkan scheduler, lalu menjalankan Express.
- `src/app.ts`: memasang middleware, endpoint publik, router API v1, dan endpoint ekspor.
- `src/modules/`: modul API berdasarkan domain.
- `frontend/src/App.jsx`: autentikasi, pemilihan dashboard berdasarkan role, navigasi, dan state lintas halaman.
- `frontend/src/roles/`: dashboard per role.

Konfigurasi lokal dibaca dari `.env`; gunakan `.env.example` sebagai daftar variabel. Jangan menyalin nilai rahasia ke dokumentasi.

## Database dan integritas data

- Migrasi dijalankan melalui `npm run migrate`, yang menerapkan DDL idempoten dari `src/database/schema.sql` (**18 tabel**, 7 indeks, dan 3 trigger *append-only*).
- Seeder dijalankan melalui `npm run seed`; berjalan idempoten pada database baru (membuat akun dan profil demo yang belum ada) tanpa menimpa profil mahasiswa yang sudah ada.
- Relasi pembimbing harus dibatasi dengan `jenis` yang tepat (`DOSEN_WALI` / `DOSBING_TA`) dan `is_aktif = TRUE`.
- `counseling_log`, `bimbingan_log`, dan `audit_log` mengikuti kebijakan *append-only* melalui trigger database `prevent_ews_log_mutation()`. `risk_score` menyimpan snapshot historis per pemindaian.
- `bimbingan_log.milestone_diperbarui` dan `tahap_milestone` mencatat apakah sesi baru mengubah milestone. Baris lama yang belum mempunyai nilai tetap `NULL`.
- Informasi finansial mahasiswa tidak boleh mengungkap nominal UKT (`status_ukt` dan `memblokir_pendaftaran` saja — BRL-14).

## Backend/API

- Base URL lokal: `http://localhost:5000/api/v1`.
- Autentikasi menggunakan access token JWT di header `Authorization: Bearer <token>`, dilengkapi *login lockout* berbasis `user:<user_id>` (anti-bypass `username`/`NIM`, 5x salah = kunci 15 menit) dan pencatatan login gagal ke `audit_log`.
- Middleware autentikasi, lockout, API key, scoping, dan role berada di `src/middlewares/`.
- `MAHASISWA`: `/students/me/risk` mengembalikan flag `belumDipindai` & status `BELUM_DIPINDAI` bila belum ada baris di `risk_score`.
- `DOSEN_WALI`: `/students/advisees` (diurutkan prioritas status `MERAH` → `KUNING` → `HIJAU` lalu skor, menyertakan IPK, TOEFL, SSKM, dan `memblokirPendaftaran`), `/students/:id/counseling` (validasi tanggal WIB), `/doswal/laporan-konseling`, dan `/doswal/laporan-konseling/pdf`.
- `DOSBING_TA`: `/dosbing/mahasiswa`, `/dosbing/bimbingan`, `/dosbing/bimbingan/:nim`, dan `/dosbing/counseling`. `createBimbingan` memvalidasi urutan milestone (menolak lompat/mundur), menghitung `hari_tanpa_bimbingan` dari `MAX(tgl_bimbingan)`, serta memicu `RiskService.recalculateStudentRisk(nim)`.
- `KAPRODI` dan `SEKRETARIS_PIMPINAN`: `/analytics/ktw`, `/escalations` (antrean aktif hanya menampilkan mahasiswa `MERAH`/`KUNING`; `PATCH /escalations/:id` mewajibkan catatan tindak lanjut non-kosong), dan `GET /api/v1/reports/export?format=pdf`.
- `SEKRETARIS_PIMPINAN`: `/audit-logs`, `/audit-logs/health` (status dinamis Background Scanner dari `scan_run`, serta WhatsApp API & Email SMTP dari `notification_log` + env), `/scans`, dan `PUT /config` (menerima array `rules`, `{ rules: [...] }`, maupun objek key-value flat termasuk bobot pilar, `BATAS_KUNING`, `BATAS_MERAH`, `JADWAL_SCAN`, `N_HARI`, dan `M_HARI`).
- `GET /api/v1/reports/export?format=pdf` menghasilkan unduhan PDF. Endpoint ini saat ini hanya mendukung PDF; format lain mendapat respons `400`.
- Integrasi notifikasi WhatsApp aktif menggunakan **Fonnte API** (`WHATSAPP_API_URL`, `WHATSAPP_API_TOKEN`) dengan fallback otomatis ke **Email SMTP (Nodemailer)**. Variabel `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_API_VERSION`, `WHATSAPP_TEMPLATE_NAME`, dan `WHATSAPP_TEMPLATE_LANG` juga disiapkan di `src/config/environment.ts` untuk opsi Meta WhatsApp Cloud API (sementara di-comment di `whatsapp.adapter.ts`).

## Laporan eksekutif Kaprodi

`AnalyticsService.getKtwAnalytics()` mengumpulkan ringkasan KTW, distribusi status risiko, bottleneck milestone, tren semester, dan ambang eskalasi. `AnalyticsController.exportReport()` menyusun PDF menggunakan PDFKit dan mengirimkannya dengan `Content-Type: application/pdf`.

Grafik PDF digambar sebagai vektor:

1. Bar distribusi status risiko.
2. Bar horizontal jumlah mahasiswa per bottleneck TA.
3. Grafik garis tren KTW untuk maksimal delapan semester terakhir.

Gunakan posisi PDFKit eksplisit untuk setiap judul dan elemen grafik agar teks tidak mewarisi koordinat dari elemen sebelumnya. Komponen frontend `KaprodiDashboard` mengunduh PDF melalui `api.downloadKtwReport()`.

## Frontend dan pagination

- `frontend/src/api.js` mengatur base URL, token, refresh token, request JSON, status kesehatan layanan (`getSystemHealth`), dan unduhan PDF.
- Dashboard `AdminDashboard` (`SEKRETARIS_PIMPINAN`) menampilkan 3 kartu kesehatan layanan (Background Scanner, WhatsApp API, Email SMTP) secara dinamis dan memperbaruinya otomatis setelah pemindaian manual.
- Dashboard tiap role hanya dirender untuk role yang sesuai.
- `frontend/src/hooks/useTablePagination.js` menyediakan page size tetap 10 dan mengembalikan subset baris.
- `frontend/src/components/TablePagination.jsx` menampilkan rentang data dan kontrol halaman.
- Lima tabel dashboard yang memakai pagination: matriks Doswal, preview laporan Doswal, audit Sekretaris Pimpinan, daftar mahasiswa Dosbing, dan riwayat bimbingan Dosbing.
- Pagination diterapkan di sisi klien; endpoint terkait saat ini tetap mengirim seluruh data yang diizinkan.

## Docker Compose

`docker-compose.yml` menjalankan empat service:

- `db`: PostgreSQL 18 dengan named volume `ews_postgres_data`; port lokal `5433`.
- `migrate`: menunggu database sehat, lalu menjalankan migrasi dari image backend.
- `backend`: API Node.js pada container port `5000`, dipetakan ke host `5001`.
- `frontend`: build React statis yang disajikan Nginx pada host `8080`; Nginx meneruskan `/api/` dan `/health` ke backend.

Salin `.env.docker.example` menjadi `.env.docker`, ganti semua secret placeholder, lalu gunakan `docker compose --env-file .env.docker`. File `.env.docker` tidak disimpan di Git.

Untuk memakai salinan data lokal:

1. Jalankan `docker compose --env-file .env.docker up -d db`.
2. Jalankan `.\scripts\restore-current-db-to-docker.ps1`. Script membaca koneksi sumber dari `.env`, membuat dump sementara, dan menolak restore jika database target sudah berisi tabel.
3. Jalankan `docker compose --env-file .env.docker up -d --build`.

Dump sementara dihapus setelah restore. Database Laragon tidak diubah; data Docker disimpan terpisah di named volume. `docker compose down` mempertahankan volume, sedangkan `docker compose down -v` menghapusnya.

## Perintah kerja

```bash
# Backend
npm run dev
npm run build
npm run migrate
npm run seed
npm run test:api

# Docker (dari root proyek)
docker compose --env-file .env.docker up -d --build
docker compose --env-file .env.docker logs -f
docker compose --env-file .env.docker down

# Frontend
cd frontend
npm run dev
npm run build
npm run lint
```

Pengujian integrasi backend memakai database sesuai `.env` dan dapat membuat perubahan data. Hindari menjalankannya pada database produksi atau data bersama.
