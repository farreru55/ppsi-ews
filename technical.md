# Catatan Teknis EWS

## Stack dan struktur

- Backend: Node.js, Express, TypeScript, PostgreSQL (`pg`), JWT, Zod, PDFKit.
- Frontend: React, Vite, Tailwind CSS, Recharts, Lucide.
- `src/server.ts`: membuka koneksi PostgreSQL, mengaktifkan scheduler, lalu menjalankan Express.
- `src/app.ts`: memasang middleware, endpoint publik, router API v1, dan endpoint ekspor.
- `src/modules/`: modul API berdasarkan domain.
- `src/utils/pdf-report.util.ts`: utilitas bersama generasi PDF (kop berlogo `src/assets/logo-undika.png`, KPI cards, tabel dengan padding/border/pewarnaan status, manajemen *page break*, footer `Halaman X dari Y`, serta renderer `renderKartuBimbinganPage`).
- `frontend/src/App.jsx`: autentikasi, pemilihan dashboard berdasarkan role, navigasi, dan state lintas halaman.
- `frontend/src/roles/`: dashboard per role (`MahasiswaDashboard`, `DosenDashboard`, `DosbingDashboard`, `KaprodiDashboard`, `AdminDashboard`).

Konfigurasi lokal dibaca dari `.env`; gunakan `.env.example` sebagai daftar variabel. Jangan menyalin nilai rahasia ke dokumentasi.

## Database dan integritas data

- Migrasi dijalankan melalui `node dist/database/migrate.js` (atau `npm run migrate`), yang menerapkan DDL idempoten dari `src/database/schema.sql` (**18 tabel**, 7 indeks, dan 3 trigger *append-only*).
- Seeder dijalankan melalui `node dist/database/seed.js` (atau `npm run seed`); berjalan idempoten tanpa melanggar trigger *append-only* (`counseling_log`, `bimbingan_log`, `audit_log`).
  - Seeder menanamkan data historis 1 tahun penuh (12 `scan_run`, ~790+ `risk_score` lintas 3 semester, 200+ `bimbingan_log` dengan `jam_mulai`/`jam_selesai`, 90+ `counseling_log` lintas Triwulan I–IV, 16+ `escalations` aktif & selesai, `notification_log` WA/Email failover, serta `audit_log` lintas kategori).
  - Menanamkan 1 `KAPRODI`, 1 `SEKRETARIS_PIMPINAN`, 5 `DOSEN_WALI`, 5 `DOSBING_TA`, dan 46 `MAHASISWA` (43 aktif dipindai, 1 `BELUM_DIPINDAI` [`mhs.baru`], 2 nonaktif).
  - Konvensi NIM: `angkatan` diturunkan konsisten dari 2 digit awal NIM (`2000 + parseInt(nim.slice(0, 2), 10)`).
- Relasi pembimbing harus dibatasi dengan `jenis` yang tepat (`DOSEN_WALI` / `DOSBING_TA`) dan `is_aktif = TRUE`.
- `counseling_log`, `bimbingan_log`, dan `audit_log` mengikuti kebijakan *append-only* melalui trigger database `prevent_ews_log_mutation()`. `risk_score` menyimpan snapshot historis per pemindaian.
- `bimbingan_log` memuat `jam_mulai TIME`, `jam_selesai TIME`, `milestone_diperbarui BOOLEAN`, dan `tahap_milestone VARCHAR(30)`. Baris lama yang belum memiliki nilai tetap `NULL` dan dirender aman sebagai `-`.
- Informasi finansial mahasiswa tidak boleh mengungkap nominal UKT (`status_ukt` dan `memblokir_pendaftaran` saja — BRL-14).

## Backend/API

- Base URL lokal: `http://localhost:5000/api/v1`.
- Autentikasi menggunakan access token JWT di header `Authorization: Bearer <token>`, dilengkapi *login lockout* berbasis `user:<user_id>` (anti-bypass `username`/`NIM`, 5x salah = kunci 15 menit) dan pencatatan login gagal ke `audit_log`.
- Middleware autentikasi, lockout, API key, scoping, dan role berada di `src/middlewares/`.
- `MAHASISWA`:
  - `GET /students/me/risk`: mengembalikan skor 4 pilar, milestone, yudisium, action plan, serta flag `belumDipindai` & status `BELUM_DIPINDAI` bila belum ada baris di `risk_score`.
  - `GET /students/me/report/pdf`: PDF Laporan Status Kelulusan & Progres EWS pribadi + lampiran terintegrasi Kartu Bimbingan TA.
  - `GET /students/me/kartu-bimbingan/pdf`: PDF standalone Kartu Bimbingan TA mahasiswa login.
- `DOSEN_WALI`:
  - `GET /students/advisees` (alias `/advisees`): diurutkan prioritas `MERAH` → `KUNING` → `HIJAU` lalu skor, menyertakan IPK, TOEFL, SSKM, dan `memblokirPendaftaran`.
  - `POST /students/:id/counseling`: validasi tanggal WIB (tidak di masa depan, `target >= tanggal`).
  - `GET /doswal/laporan-konseling` & `GET /doswal/laporan-konseling/pdf`: laporan triwulanan berisi KPI cakupan, daftar prioritas mahasiswa berisiko (`MERAH`/`KUNING`) beserta status sudah/belum dikonseling pada periode tersebut (tanpa nominal UKT / BRL-14), rekap hasil konseling, dan blok pengesahan ganda (Dosen Wali & Kaprodi).
- `DOSBING_TA`:
  - `GET /dosbing/mahasiswa`, `GET /dosbing/bimbingan`, `GET /dosbing/bimbingan/:nim`, `POST /dosbing/bimbingan`, dan `POST /dosbing/counseling`.
  - `POST /dosbing/bimbingan` mewajibkan `jam_mulai` & `jam_selesai` (`HH:MM`, `jam_selesai > jam_mulai`), memvalidasi urutan milestone (menolak lompat/mundur), menghitung `hari_tanpa_bimbingan` dari `MAX(tgl_bimbingan)`, serta memicu `RiskService.recalculateStudentRisk(nim)`.
  - `GET /dosbing/report/pdf`: PDF Laporan Bimbingan TA Terintegrasi (rekap seluruh mahasiswa bimbingan aktif, riwayat konseling TA, dan halaman Kartu Bimbingan TA untuk setiap mahasiswa bimbingan aktif).
  - `GET /dosbing/bimbingan/:nim/kartu-bimbingan/pdf`: PDF standalone Kartu Bimbingan TA per mahasiswa (dengan validasi `assertAdvisee`).
- `KAPRODI` dan `SEKRETARIS_PIMPINAN`:
  - `GET /analytics/ktw`, `GET /escalations` (antrean aktif hanya menampilkan mahasiswa `MERAH`/`KUNING`; `PATCH /escalations/:id` mewajibkan catatan tindak lanjut non-kosong).
  - `GET /api/v1/reports/export?format=pdf`: Laporan Eksekutif Kesehatan KTW & Bottleneck TA (format selain PDF mendapat `400`).
- `SEKRETARIS_PIMPINAN`:
  - `GET /audit-logs`, `GET /audit-logs/health` (status dinamis Background Scanner dari `scan_run`, WhatsApp API & Email SMTP dari `notification_log` + env), `GET /audit-logs/report/pdf` (Laporan Tata Kelola, Kesehatan Sistem & Audit Log EWS), `POST /scans`, dan `PUT /config` (bobot 4 pilar, `BATAS_KUNING`, `BATAS_MERAH`, `JADWAL_SCAN`, `N_HARI`, `M_HARI`).
- Integrasi notifikasi WhatsApp aktif menggunakan **Fonnte API** (`WHATSAPP_API_URL`, `WHATSAPP_API_TOKEN`) dengan fallback otomatis ke **Email SMTP (Nodemailer)**. Variabel Meta WhatsApp Cloud API tetap disiapkan di `src/config/environment.ts` (di-comment di `whatsapp.adapter.ts`).

## Sistem Pelaporan PDF & Kartu Bimbingan

Seluruh 7 endpoint ekspor PDF memakai helper bersama di `src/utils/pdf-report.util.ts` (`PDFDocument` A4 margin `42pt`, `bufferPages: true`):

- **Aset & Encoding**: Logo diambil dari `src/assets/logo-undika.png` (dengan fallback `dist/assets/logo-undika.png` dan `frontend/public/logo-undika.png`; disalin ke image produksi via `Dockerfile`). Fungsi `sanitizeText()` menormalisasi karakter non-WinAnsi (`≥`, `≤`, `→`) agar aman di font standar Helvetica PDFKit.
- **Konvensi Waktu WIB**: Seluruh tanggal cetak dan nama file berbasis WIB (`UTC+7`); `formatTanggalIndonesia()` otomatis mengonversi `new Date()` satu kali ke WIB.
- **Keterbacaan Tabel (`drawTable`)**: Menggunakan padding horizontal `7pt`, padding vertikal `6.5pt`, tinggi baris minimum `26pt`, `lineGap: 2.2pt`, tinggi header dinamis (min `25pt`), garis pemisah vertikal/horizontal, *zebra striping*, *bold* pada baris utama kolom identitas, pewarnaan status semantik, dan *page break* anti-orphan pada `drawSectionHeading`.
- **Template Kartu Bimbingan (`renderKartuBimbinganPage`)**: Diadaptasi dari `docs/Pusat Pelayanan Kerja Praktik (PPKP) Univeristas Dinamika.docx` untuk Tugas Akhir — memuat logo Undika, `SEMESTER TA XX.X`, judul merah bergaris bawah `KARTU BIMBINGAN TUGAS AKHIR`, tabel metadata huruf kapital (termasuk jumlah sesi terverifikasi vs minimal & tahap aktif), tabel `JADWAL BIMBINGAN` (`No`, `Tanggal`, `Jam (mulai - selesai)`, `Materi Bimbingan & Catatan Revisi`, `Update Milestone` — tanpa kolom tanda tangan mahasiswa dan paraf dosen, minimal 8 baris slot), catatan BRL-05, serta blok persetujuan Dosen Pembimbing.
- **Grafik Vektor Kaprodi (`AnalyticsController.exportReport`)**:
  1. Bar distribusi status risiko.
  2. Bar horizontal jumlah mahasiswa per bottleneck TA.
  3. Grafik garis tren KTW (maksimal 8 semester terakhir dengan margin kiri-kanan agar label nilai tidak menimpa sumbu Y).
  4. Dilengkapi tabel Sebaran Risiko per Angkatan, Analisis Faktor Pemicu Risiko Utama, Daftar Kasus Eskalasi & Keputusan Prodi, serta Daftar Mahasiswa Red Alert (`MERAH`).

## Frontend dan pagination

- `frontend/src/api.js` mengatur base URL, token, refresh token, request JSON, `getSystemHealth`, serta 7 method unduhan PDF:
  - `downloadMyReport()`, `downloadMyKartuBimbingan()`
  - `downloadDosbingReport()`, `downloadDosbingKartuBimbingan(nim)`
  - `downloadDoswalReport(year, quarter)`
  - `downloadKtwReport()`
  - `downloadAdminAuditReport()`
- `DosbingDashboard` menyediakan input `jam_mulai` & `jam_selesai` (`type="time"`) beserta validasi klien (`jam_selesai > jam_mulai`), menampilkan kolom `JAM` pada tabel & drawer riwayat, tombol **Ekspor Laporan & Kartu Bimbingan (PDF)** di header, serta tombol **Kartu PDF** pada setiap baris mahasiswa & drawer riwayat.
- `MahasiswaDashboard` menyediakan tombol **Unduh Laporan EWS (PDF)** dan **Kartu Bimbingan (PDF)** di header serta shortcut **Cetak Kartu Bimbingan** pada bagian Milestone TA.
- `AdminDashboard` (`SEKRETARIS_PIMPINAN`) menampilkan 3 kartu kesehatan layanan dinamis dan menyediakan tombol **Unduh Laporan Sistem & Audit (PDF)** serta **Laporan KTW (PDF)**.
- `frontend/src/hooks/useTablePagination.js` menyediakan page size tetap 10 untuk 5 tabel dashboard: matriks Doswal, preview laporan Doswal, audit Sekretaris Pimpinan, daftar mahasiswa Dosbing, dan riwayat bimbingan Dosbing.

## Docker Compose

`docker-compose.yml` menjalankan empat service:

- `db`: PostgreSQL 18 dengan named volume `ews_postgres_data`; port lokal `5433`.
- `migrate`: menunggu database sehat, lalu menjalankan migrasi dari image backend (`dist/database/migrate.js`).
- `backend`: API Node.js pada container port `5000`, dipetakan ke host `5001` (menyertakan `dist/database/schema.sql` dan `dist/assets/logo-undika.png`).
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
npm run build
node dist/database/migrate.js
node dist/database/seed.js
npm run dev
npm run test:api

# Docker (dari root proyek)
docker compose --env-file .env.docker up -d --build
docker compose --env-file .env.docker exec backend node dist/database/seed.js
docker compose --env-file .env.docker logs -f
docker compose --env-file .env.docker down

# Frontend
cd frontend
npm run dev
npm run build
npm run lint
```

Pengujian integrasi backend memakai database sesuai `.env` dan dapat membuat perubahan data. Hindari menjalankannya pada database produksi atau data bersama.
