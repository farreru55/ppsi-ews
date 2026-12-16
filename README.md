# Early Warning System (EWS) Keterlambatan Kelulusan Mahasiswa - Backend REST API

Backend REST API untuk sistem pendukung keputusan (Decision Support System) **Early Warning System (EWS) Keterlambatan Kelulusan Mahasiswa** Universitas Dinamika berbasis **Node.js + Express.js + TypeScript + PostgreSQL**, 
---

## 1. Fitur Utama

- **Multi-Factor Risk Scoring Engine (BRL-01, BRL-02, BRL-03)**:
  - 4 Pilar: Tugas Akhir (40%), Akademik (30%), Non-Akademik/SSKM (15%), Keuangan (15%).
  - Klasifikasi: Hijau (0–39), Kuning (40–69), Merah (70–100).
  - Normalisasi bobot dinamis jika pilar data tidak lengkap atau mahasiswa belum mengambil TA aktif.
- **Aturan Override & Batas Bawah**:
  - **BRL-04**: `skor_total >= BATAS_MERAH` atau sisa masa studi $\le 1$ semester $\rightarrow$ **Merah/Red Alert** otomatis.
  - **BRL-09**: Sisa masa studi $\le 2$ semester $\rightarrow$ minimal **Kuning**.
  - **BRL-05, BRL-06, BRL-08**: Bimbingan macet $> 30$ hari, presensi $< 75\%$, atau tunggakan UKT yang memblokir ujian/sidang $\rightarrow$ minimal **Kuning**.
- **Pelacakan Milestone TA & Deteksi Kemacetan (FR3, BRL-05)**:
  - Pelacakan 6 tahap berurutan (tidak boleh melompat/mundur): Proposal $\rightarrow$ Sempro $\rightarrow$ Bimbingan $\rightarrow$ Semhas $\rightarrow$ Sidang $\rightarrow$ Yudisium.
  - Validasi syarat minimal 8 bimbingan terverifikasi (penambah skor risiko aktif bila bimbingan $< 4$ sesi).
  - Deteksi bimbingan macet/pasif $> 30$ hari dihitung dinamis dari tanggal `bimbingan_log` terakhir, serta *recalculate* skor otomatis setelah sesi bimbingan dicatat.
- **Monitoring Akademik & Presensi (FR11, FR12, BRL-06)**:
  - Peringatan dini presensi perkuliahan $< 75\%$, nilai E, IPK $< 2.75$, dan skor TOEFL $< 450$.
  - Checklist Yudisium otomatis: Bebas nilai E, skor TOEFL $\ge 450$, minimal 8x bimbingan, SSKM $\ge 100$, dan Bebas Pustaka.
- **Privasi Keuangan (BRL-14)**:
  - Sistem hanya mengembalikan status `LUNAS` atau `MENUNGGAK` (serta status memblokir pendaftaran) tanpa pernah menampilkan nominal rupiah.
- **Eskalasi Berjenjang (BRL-11)**:
  - Evaluasi berkala menggunakan parameter `N_HARI` (default 3 hari) dan `M_HARI` (default 14 hari) untuk antrean eskalasi mahasiswa `MERAH`/`KUNING` ke Kaprodi.
- **Notifikasi Multi-Kanal dengan Failover (BRL-10, FR4)**:
  - Pengiriman via WhatsApp Gateway (**Fonnte API**) dengan fallback otomatis ke **Email SMTP (Nodemailer)** dan pencatatan ke `notification_log`.
- **Akuntabilitas & Append-Only (BRL-16)**:
  - Tabel `counseling_log`, `bimbingan_log`, dan `audit_log` diproteksi trigger PostgreSQL (`prevent_ews_log_mutation()`) penolak `DELETE` dan `UPDATE`.
- **Integrasi Ekosistem Smart University (BRL-04, FR10)**:
  - Outbound Webhook ke AI Academic Advisor dengan tanda tangan HMAC-SHA256 (`risk.threshold_reached`).
  - Webhook Receiver dari AI Academic Advisor untuk memasukkan rekomendasi action plan.
  - Inbound REST API untuk Smart Scheduling (`/integration/students/at-risk-courses`) dan University Dashboard (`/integration/analytics/aggregate`).

---

## 2. Struktur Proyek

```
backend/
├── src/
│   ├── config/
│   │   ├── database.ts             # Pool koneksi pg & query helper
│   │   └── environment.ts          # Typed environment variables
│   ├── database/
│   │   ├── schema.sql              # Skema idempoten: 18 tabel, 7 indeks, & 3 trigger append-only
│   │   ├── migrate.ts              # Script eksekusi DDL migrasi
│   │   └── seed.ts                 # Seeder demo 5 peran dan log konseling/bimbingan lintas triwulan
│   ├── middlewares/
│   │   ├── auth.middleware.ts      # Verifikasi JWT bearer token
│   │   ├── role.middleware.ts      # Verifikasi peran RBAC
│   │   ├── scope.middleware.ts     # Enforce cakupan data BRL-13
│   │   ├── api-key.middleware.ts   # Autentikasi API Key ekosistem Smart University
│   │   ├── rate-limit.middleware.ts# Lockout 15 menit setelah 5 kali gagal login
│   │   └── error.middleware.ts     # Global error handler
│   ├── modules/
│   │   ├── auth/                   # Login, refresh token, profil akun
│   │   ├── students/               # Detail risiko mhs, advisees dosen wali
│   │   ├── doswal/                 # Laporan konseling triwulanan dan PDF Dosen Wali
│   │   ├── dosbing/                # Daftar mahasiswa TA dan log bimbingan
│   │   ├── risk/                   # Multi-Factor Risk Scoring Engine
│   │   ├── milestones/             # Tracking tahap TA & log bimbingan
│   │   ├── academic/               # Presensi, IPK, SKS, nilai E, TOEFL, yudisium
│   │   ├── finance/                # Status pelunasan UKT (BRL-14)
│   │   ├── counseling/             # Form & log konseling dosen (append-only)
│   │   ├── action-plans/           # Action plan AI/Dosen & update status mhs
│   │   ├── notifications/          # Notifikasi failover WA -> Email
│   │   ├── escalations/            # Antrean eskalasi N=3 dan M=14 hari
│   │   ├── analytics/              # Agregat KTW prodi & ekspor laporan PDF/Excel
│   │   ├── configuration/          # Konfigurasi bobot, threshold, aturan per prodi
│   │   └── audit/                  # Riwayat audit log sistem (append-only)
│   ├── jobs/
│   │   ├── scan.job.ts             # Scheduler pemindaian otomatis berkala
│   │   └── escalation.job.ts       # Scheduler evaluasi eskalasi harian
│   ├── integrations/
│   │   ├── whatsapp/               # Adapter gateway WhatsApp
│   │   ├── email/                  # Adapter SMTP Nodemailer
│   │   └── ai-advisor/             # Dispatcher webhook AI Advisor (HMAC-SHA256)
│   ├── utils/
│   │   ├── jwt.util.ts
│   │   ├── hmac.util.ts
│   │   ├── response.util.ts
│   │   └── logger.util.ts
│   ├── app.ts                      # Express app setup
│   ├── server.ts                   # Server bootstrap & cron initializer
│   └── test-api.ts                 # Automated test suite (33 skenario pengujian)
├── .env.example
├── .env
├── package.json
└── tsconfig.json
```

---

## 3. Akun Pengguna untuk Pengujian

Semua akun di bawah menggunakan kata sandi: `password123`

| Username | Peran | Deskripsi |
|---|---|---|
| `sekpim` | `SEKRETARIS_PIMPINAN` | Konfigurasi rule, pemindaian, dan audit sistem |
| `kaprodi.si` | `KAPRODI` | Dr. Hendra Wijaya, M.Kom (Kaprodi S1 SI) |
| `doswal` | `DOSEN_WALI` | Bagus Tilas Hidayatullah (Dosen Wali) |
| `doswal.diana` | `DOSEN_WALI` | Diana Rahmawati, S.T., M.T. (Dosen Wali) |
| `dosbing` | `DOSBING_TA` | Rizky Pratama (Dosen Pembimbing TA) |
| `dosbing2` | `DOSBING_TA` | Dosen Pembimbing Demo 2 (NIDN demo `9999999999`) |
| `26410105001` | `MAHASISWA` | Bagus Tilas Mahasiswa |
| `mahasiswa` | `MAHASISWA` | Michael Christopher (NIM `24410100007`; login dengan username atau NIM) |
| `24410100016` | `MAHASISWA` | Farrel Endra A. (Status **KUNING** / BRL-09 Sisa studi $\le 2$ sem) |
| `24410100013` | `MAHASISWA` | Novian Ardi Z. (Status **KUNING** / BRL-06 Presensi $< 75\%$) |
| `24410100015` | `MAHASISWA` | Dimitri Yusuf P. (Status **KUNING** / BRL-05 Bimbingan macet 45 hari) |
| `24410100017` | `MAHASISWA` | Rafi Firdaus F. (Status **KUNING** / BRL-08 Tunggakan UKT blokir sidang) |

Mahasiswa aktif yang memiliki data tugas akhir dibagi rata ke dua akun DOSBING berdasarkan urutan NIM.

---

## 4. Cara Menjalankan

### Persyaratan:
- Node.js v18+ (teruji pada Node.js v26)
- PostgreSQL 14+ (teruji pada PostgreSQL 18 di `localhost:5432`)

### Langkah Menjalankan:
1. Pastikan PostgreSQL berjalan dan database `ews_db` telah dibuat.
2. Atur kredensial pada `.env` (default: host localhost, user `postgres`, password `root`, database `ews_db`).
3. Jalankan migrasi basis data (mempertahankan tabel yang ada dan menerapkan penyesuaian skema):
   ```bash
   npm run migrate
   ```
4. Jalankan seeder basis data:
   ```bash
   npm run seed
   ```
   Seeder menambahkan akun dan profil demo yang belum ada sesuai daftar akun di bawah. Profil mahasiswa yang sudah ada tidak ditimpa. Akun mahasiswa baru memakai kata sandi `password123`; seeder tetap memerlukan akun `mahasiswa` yang terhubung ke mahasiswa aktif.
5. Jalankan server pengembangan:
   ```bash
   npm run dev
   ```
   Atau build dan jalankan versi produksi:
   ```bash
   npm run build
   npm start
   ```
6. Jalankan pengujian integrasi otomatis (33 skenario test):
   ```bash
   npm run test:api
   ```

### Menjalankan dengan Docker Compose

Stack Docker terdiri dari PostgreSQL, backend API, dan frontend Nginx. Untuk demo baru, database berjalan terpisah di volume Docker dan tidak menyentuh database Laragon.

1. Salin template konfigurasi dan ganti seluruh secret placeholder dengan nilai acak lokal:
   ```powershell
   Copy-Item .env.docker.example .env.docker
   ```
   Untuk notifikasi nyata, isi `WHATSAPP_API_TOKEN` dengan token Fonnte dan lengkapi kredensial `SMTP_*`. Penerima adalah mahasiswa terkait; kirim hanya saat status berubah ke KUNING atau MERAH, bukan pada scan pertama atau scan berulang dengan status sama. Isi `no_wa` dan `email` mahasiswa dengan kontak yang kamu kontrol sebelum mengaktifkan scan risiko.
   Setelah mengubah `.env.docker`, muat ulang konfigurasi backend:
   ```powershell
   docker compose --env-file .env.docker up -d --force-recreate backend
   ```
2. Build dan jalankan seluruh layanan. Migrasi skema berjalan otomatis:
   ```powershell
   docker compose --env-file .env.docker up -d --build
   ```
3. Isi database dengan data demo:
   ```powershell
   docker compose --env-file .env.docker exec backend node dist/database/seed.js
   ```
4. Buka frontend di `http://localhost:8080` dan masuk dengan akun `mahasiswa` / `password123`. API tersedia di `http://localhost:5001`; PostgreSQL Docker untuk DBeaver di `localhost:5433`.
5. Untuk menghentikan layanan tanpa menghapus data:
   ```powershell
   docker compose --env-file .env.docker down
   ```

Volume `ews_postgres_data` dipertahankan saat container dihentikan. Jangan gunakan `docker compose down -v` kecuali memang ingin menghapus database Docker.

Untuk memakai database lokal yang sudah ada, siapkan `.env` beserta kredensial PostgreSQL lokal dan `pg_dump.exe`, lalu jalankan `docker compose --env-file .env.docker up -d db` diikuti `.\scripts\restore-current-db-to-docker.ps1`. Setelah itu, jalankan build dan start pada langkah 2, lalu buka frontend pada langkah 4. Lewati seeding demo pada langkah 3 kecuali memang ingin menambahkan data demo ke salinan database. Restore hanya menyalin data ke volume Docker.

---

## 5. Ringkasan Endpoint Inti

Base URL: `http://localhost:5000/api/v1`

| Method | Endpoint | Hak Akses | Keterangan |
|---|---|---|---|
| `GET` | `/health` | Publik | Status uptime server EWS |
| `POST` | `/api/v1/auth/login` | Publik | Autentikasi JWT & refresh token (lockout 15m jika 5x gagal) |
| `POST` | `/api/v1/auth/refresh` | Publik | Perpanjangan access token |
| `GET` | `/api/v1/auth/me` | Semua Peran | Profil akun pengguna yang sedang login |
| `GET` | `/api/v1/students/me/risk` | `MAHASISWA` | Skor total, gauge status, dan 4 pilar pribadi |
| `GET` | `/api/v1/advisees` | `DOSEN_WALI` | Matriks mahasiswa perwalian aktif (cakupan `DOSEN_WALI`) |
| `GET` | `/api/v1/doswal/laporan-konseling?tahun=2025&triwulan=1` | `DOSEN_WALI` | Ringkasan dan riwayat konseling triwulanan |
| `GET` | `/api/v1/doswal/laporan-konseling/pdf?tahun=2025&triwulan=1` | `DOSEN_WALI` | Unduh PDF laporan konseling triwulanan |
| `GET` | `/api/v1/dosbing/mahasiswa` | `DOSBING_TA` | Mahasiswa bimbingan TA, milestone, progres, dan risiko |
| `GET` | `/api/v1/dosbing/bimbingan` | `DOSBING_TA` | Riwayat sesi bimbingan TA mahasiswa bimbingan aktif, termasuk status update milestone |
| `POST` | `/api/v1/dosbing/bimbingan` | `DOSBING_TA` | Catat sesi bimbingan, update progres/milestone, dan audit |
| `GET` | `/api/v1/dosbing/bimbingan/:nim` | `DOSBING_TA` | Riwayat bimbingan mahasiswa yang ditugaskan |
| `POST` | `/api/v1/dosbing/counseling` | `DOSBING_TA` | Catat konseling tindak lanjut TA |
| `GET` | `/api/v1/students/:id/risk` | Sesuai Scoping RBAC | Detail pemicu, riwayat tren, presensi, UKT |
| `GET` | `/api/v1/students/:id/milestones` | Sesuai Scoping RBAC | Milestone TA, status macet $> 30$ hari, validasi $\ge 8$ bimbingan |
| `POST` | `/api/v1/students/:id/counseling` | Dosen Terkait | Mencatat hasil konseling (append-only) |
| `PATCH` | `/api/v1/action-plans/:id` | Mhs / Dosen / Sekretaris Pimpinan | Memperbarui status pelaksanaan action plan |
| `GET` | `/api/v1/escalations` | Dosen / Kaprodi / Sekretaris Pimpinan | Antrean kasus aktif (`MERAH`/`KUNING`) & riwayat eskalasi |
| `PATCH` | `/api/v1/escalations/:id` | Kaprodi / Dosen Wali / Sekretaris Pimpinan | Mencatat tindak lanjut kasus eskalasi (catatan wajib diisi) |
| `GET` | `/api/v1/analytics/ktw` | `KAPRODI`, `SEKRETARIS_PIMPINAN` | Kesehatan KTW prodi & bottleneck analytics |
| `GET` | `/api/v1/reports/export` | `KAPRODI`, `SEKRETARIS_PIMPINAN` | Ekspor laporan eksekutif PDF (`?format=pdf`) |
| `GET` | `/api/v1/config` | `SEKRETARIS_PIMPINAN`, `KAPRODI` | Membaca konfigurasi bobot, ambang batas, jadwal scan, N, M |
| `PUT` | `/api/v1/config` | `SEKRETARIS_PIMPINAN` | Mengubah bobot, ambang batas (`BATAS_KUNING`, `BATAS_MERAH`), `JADWAL_SCAN`, dan parameter eskalasi tanpa re-deploy |
| `POST` | `/api/v1/scans` | `SEKRETARIS_PIMPINAN` | Menjalankan pemindaian manual (202 Accepted) |
| `GET` | `/api/v1/audit-logs` | `SEKRETARIS_PIMPINAN` | Jejak audit aktivitas pengguna (append-only) |
| `GET` | `/api/v1/audit-logs/health` | `SEKRETARIS_PIMPINAN` | Status kesehatan dinamis layanan (Scanner, WhatsApp API, Email SMTP) |
| `GET` | `/api/v1/integration/analytics/aggregate` | API Key | Data agregat untuk University Dashboard |
| `GET` | `/api/v1/integration/students/at-risk-courses` | API Key | Daftar mahasiswa berisiko untuk Smart Scheduling |
| `POST` | `/api/v1/integration/webhooks/ai-advisor` | HMAC Signature | Menerima rekomendasi action plan dari AI Advisor |
