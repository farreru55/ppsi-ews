# Early Warning System (EWS) Keterlambatan Kelulusan Mahasiswa

Sistem pendukung keputusan (*Decision Support System*) **Early Warning System (EWS) Keterlambatan Kelulusan Mahasiswa** Universitas Dinamika berbasis **Node.js + Express.js + TypeScript + PostgreSQL** (backend REST API) dan **React + Vite + Tailwind CSS** (frontend).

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
- **Pelacakan Milestone TA, Jadwal Bimbingan & Kartu Bimbingan (FR3, BRL-05)**:
  - Pelacakan 6 tahap berurutan (tidak boleh melompat/mundur): Proposal $\rightarrow$ Sempro $\rightarrow$ Bimbingan $\rightarrow$ Semhas $\rightarrow$ Sidang $\rightarrow$ Yudisium.
  - Pencatatan sesi bimbingan TA dilengkapi **jam mulai – jam selesai** (`jam_mulai`, `jam_selesai`), topik/materi, catatan revisi, serta status pembaruan milestone.
  - Validasi syarat minimal 8 bimbingan terverifikasi (penambah skor risiko aktif bila bimbingan $< 4$ sesi).
  - Deteksi bimbingan macet/pasif $> 30$ hari dihitung dinamis dari tanggal `bimbingan_log` terakhir, serta *recalculate* skor otomatis setelah sesi bimbingan dicatat.
  - Ekspor **Kartu Bimbingan Tugas Akhir (PDF)** yang terintegrasi dengan laporan dan diadaptasi dari template resmi Universitas Dinamika (tanpa kolom tanda tangan mahasiswa/paraf dosen, kolom disesuaikan dengan data aplikasi).
- **Ekspor Laporan PDF untuk Seluruh 5 Peran Pengguna**:
  - **Mahasiswa**: Laporan Status Kelulusan & Progres EWS Pribadi (4 pilar, milestone, checklist yudisium, action plan, konseling, serta lampiran terintegrasi Kartu Bimbingan TA) dan unduhan standalone Kartu Bimbingan TA.
  - **Dosen Pembimbing TA (`DOSBING_TA`)**: Laporan Bimbingan TA Terintegrasi (rekap progres seluruh mahasiswa bimbingan aktif, riwayat konseling TA, dan halaman Kartu Bimbingan TA untuk setiap mahasiswa bimbingan aktif) serta unduhan Kartu Bimbingan TA per mahasiswa.
  - **Dosen Wali (`DOSEN_WALI`)**: Laporan Perwalian & Konseling Triwulanan (KPI cakupan konseling, daftar prioritas mahasiswa berisiko Kuning/Merah tanpa nominal UKT, rekap konseling triwulan, dan pengesahan ganda Dosen Wali & Kaprodi).
  - **Kaprodi (`KAPRODI`)**: Laporan Eksekutif Kesehatan KTW & Bottleneck TA (grafik vektor distribusi risiko, bottleneck TA, dan tren KTW per semester; sebaran risiko per angkatan; analisis faktor pemicu utama; daftar kasus eskalasi & keputusan prodi; serta daftar mahasiswa Red Alert).
  - **Sekretaris Pimpinan (`SEKRETARIS_PIMPINAN`)**: Laporan Tata Kelola, Kesehatan Sistem & Audit EWS (kesehatan Background Scanner, WhatsApp API & Email SMTP failover; ringkasan cakupan lintas prodi; parameter aturan aktif; 10 eksekusi pemindaian terakhir; rekap kategori & tabel *append-only* audit log) serta shortcut Laporan Eksekutif KTW institusi.
- **Monitoring Akademik & Presensi (FR11, FR12, BRL-06)**:
  - Peringatan dini presensi perkuliahan $< 75\%$, nilai E, IPK $< 2.75$, dan skor TOEFL $< 450$.
  - Checklist Yudisium otomatis: Bebas nilai E, skor TOEFL $\ge 450$, minimal 8x bimbingan, SSKM $\ge 100$, dan Bebas Pustaka.
- **Privasi Keuangan (BRL-14)**:
  - Sistem hanya mengembalikan status `LUNAS` atau `MENUNGGAK` (serta status memblokir pendaftaran) tanpa pernah menampilkan nominal rupiah, baik di UI maupun seluruh laporan PDF.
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
ppsi-ews/
├── src/
│   ├── assets/
│   │   └── logo-undika.png         # Logo resmi Universitas Dinamika untuk header & Kartu Bimbingan PDF
│   ├── config/
│   │   ├── database.ts             # Pool koneksi pg & query helper
│   │   └── environment.ts          # Typed environment variables
│   ├── database/
│   │   ├── schema.sql              # Skema idempoten: 18 tabel, 7 indeks, & 3 trigger append-only
│   │   ├── migrate.ts              # Script eksekusi DDL migrasi
│   │   └── seed.ts                 # Seeder komprehensif 1 tahun (57+ akun, 46 mhs, 4 triwulan, 12 scan)
│   ├── middlewares/
│   │   ├── auth.middleware.ts      # Verifikasi JWT bearer token
│   │   ├── role.middleware.ts      # Verifikasi peran RBAC
│   │   ├── scope.middleware.ts     # Enforce cakupan data BRL-13
│   │   ├── api-key.middleware.ts   # Autentikasi API Key ekosistem Smart University
│   │   ├── rate-limit.middleware.ts# Lockout 15 menit setelah 5 kali gagal login
│   │   └── error.middleware.ts     # Global error handler
│   ├── modules/
│   │   ├── auth/                   # Login, refresh token, profil akun
│   │   ├── students/               # Detail risiko mhs, advisees dosen wali, laporan EWS & Kartu Bimbingan mhs
│   │   ├── doswal/                 # Laporan perwalian & konseling triwulanan (JSON & PDF)
│   │   ├── dosbing/                # Mahasiswa bimbingan TA, log bimbingan (dengan jam), laporan terintegrasi & Kartu Bimbingan PDF
│   │   ├── risk/                   # Multi-Factor Risk Scoring Engine
│   │   ├── milestones/             # Tracking tahap TA & log bimbingan
│   │   ├── academic/               # Presensi, IPK, SKS, nilai E, TOEFL, yudisium
│   │   ├── finance/                # Status pelunasan UKT (BRL-14)
│   │   ├── counseling/             # Form & log konseling dosen (append-only)
│   │   ├── action-plans/           # Action plan AI/Dosen & update status mhs
│   │   ├── notifications/          # Notifikasi failover WA -> Email
│   │   ├── escalations/            # Antrean eskalasi N=3 dan M=14 hari
│   │   ├── analytics/              # Agregat KTW prodi & laporan eksekutif PDF (grafik vektor + tabel analitik)
│   │   ├── configuration/          # Konfigurasi bobot, threshold, jadwal scan, & eskalasi
│   │   └── audit/                  # Riwayat audit log (append-only), health check, & laporan tata kelola PDF
│   ├── jobs/
│   │   ├── scan.job.ts             # Scheduler pemindaian otomatis berkala
│   │   └── escalation.job.ts       # Scheduler evaluasi eskalasi harian
│   ├── integrations/
│   │   ├── whatsapp/               # Adapter gateway WhatsApp (Fonnte)
│   │   ├── email/                  # Adapter SMTP Nodemailer
│   │   └── ai-advisor/             # Dispatcher webhook AI Advisor (HMAC-SHA256)
│   ├── utils/
│   │   ├── jwt.util.ts
│   │   ├── hmac.util.ts
│   │   ├── pdf-report.util.ts      # Helper kop resmi, KPI card, tabel rapi, & renderer Kartu Bimbingan TA
│   │   ├── response.util.ts
│   │   └── logger.util.ts
│   ├── app.ts                      # Express app setup
│   ├── server.ts                   # Server bootstrap & cron initializer
│   └── test-api.ts                 # Automated test suite
├── frontend/                       # Aplikasi React + Vite + Tailwind CSS (5 dashboard role)
├── docs/                           # Dokumen BRD, Proposal, SRS, SDD, QA, & template Kartu Bimbingan
├── scripts/                        # Utilitas migrasi database lokal ke Docker
├── .env.example
├── docker-compose.yml
├── Dockerfile
├── package.json
└── tsconfig.json
```

---

## 3. Akun Pengguna untuk Pengujian (Seeder 1 Tahun)

Semua akun demo menggunakan kata sandi: `password123`. Dua digit awal NIM mahasiswa merepresentasikan tahun angkatan (misal `24...` = Angkatan `2024`, `20...` = Angkatan `2020`).

| Peran | Jumlah | Username Demo | Keterangan |
|---|---|---|---|
| `SEKRETARIS_PIMPINAN` | 1 | `sekpim` | Konfigurasi aturan, pemindaian, kesehatan layanan, & laporan audit sistem |
| `KAPRODI` | 1 | `kaprodi.si` | Dr. Hendra Wijaya, M.Kom. (Kaprodi S1 SI) |
| `DOSEN_WALI` | 5 | `doswal`, `doswal.diana`, `doswal.arif`, `doswal.sinta`, `doswal.budi` | Masing-masing membimbing 8–11 mahasiswa aktif dengan konseling lintas Triwulan I–IV |
| `DOSBING_TA` | 5 | `dosbing`, `dosbing2`, `dosbing3`, `dosbing4`, `dosbing5` | Masing-masing membimbing 8–11 mahasiswa TA aktif (0–10 sesi bimbingan dengan jam mulai–selesai) |
| `MAHASISWA` | 46 | `mahasiswa` (`24410100007`), `mhs.baru` (`23410100099`), serta 44 NIM lainnya (`19...` s.d. `26...`) | Mencakup 43 aktif dipindai (HIJAU, KUNING, MERAH lintas pemicu & 6 tahap TA), 1 aktif `BELUM_DIPINDAI` (`mhs.baru`), dan 2 nonaktif (alumni & cuti) |

Contoh akun mahasiswa dengan skenario kunci:
- `mahasiswa` (`24410100007`, Angkatan 2024) — Michael Christopher (Status **KUNING**, bimbingan macet, 1 nilai E, TOEFL & SSKM kurang).
- `26410105001` (Angkatan 2026) — Bagus Tilas Mahasiswa (Status **HIJAU**, tahap Yudisium, >= 8 bimbingan, bebas pustaka).
- `24410100016` (Angkatan 2024) — Farrel Endra A. (Status **KUNING**, sisa studi $\le 2$ semester / BRL-09).
- `24410100013` (Angkatan 2024) — Novian Ardi Z. (Status **KUNING**, presensi $< 75\%$ / BRL-06).
- `24410100015` (Angkatan 2024) — Dimitri Yusuf P. (Status **MERAH**, bimbingan macet $> 40$ hari & perpanjangan TA).
- `24410100017` (Angkatan 2024) — Rafi Firdaus F. (Status **KUNING**, tunggakan UKT memblokir pendaftaran / BRL-08).
- `19410100004` (Angkatan 2019) — Aditya Prakoso (Status **MERAH**, sisa studi 1 semester, macet 92 hari, 2 nilai E, eskalasi aktif).
- `20410100019` (Angkatan 2020) — Galih Ramadhan (Status **MERAH**, 0 sesi bimbingan TA untuk uji Kartu Bimbingan kosong).
- `mhs.baru` (`23410100099`, Angkatan 2023) — Raka Pratama Wijaya (Status **`BELUM_DIPINDAI`**).

---

## 4. Cara Menjalankan

### Persyaratan:
- Node.js v18+ (teruji pada Node.js v26)
- PostgreSQL 14+ (teruji pada PostgreSQL 18 di `localhost:5432`)

### Langkah Menjalankan (Lokal):
1. Pastikan PostgreSQL berjalan dan database `ews_db` telah dibuat.
2. Atur kredensial pada `.env` (salin dari `.env.example`).
3. Build backend, lalu jalankan migrasi & seeder basis data (idempoten):
   ```bash
   npm run build
   node dist/database/migrate.js
   node dist/database/seed.js
   ```
   *(Atau menggunakan `npm run migrate` dan `npm run seed` pada lingkungan yang mendukung `ts-node`.)*
4. Jalankan backend:
   ```bash
   npm run dev
   # atau versi hasil build:
   npm start
   ```
5. Jalankan frontend (di terminal terpisah):
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

### Menjalankan dengan Docker Compose

Stack Docker terdiri dari PostgreSQL, migrator otomatis, backend API, dan frontend Nginx. Database Docker berjalan terpisah di named volume `ews_postgres_data` tanpa menyentuh database Laragon.

1. Salin template konfigurasi dan ganti seluruh secret placeholder:
   ```powershell
   Copy-Item .env.docker.example .env.docker
   ```
   Untuk notifikasi nyata, isi `WHATSAPP_API_TOKEN` (Fonnte) dan kredensial `SMTP_*`. Setelah mengubah `.env.docker`, muat ulang container backend:
   ```powershell
   docker compose --env-file .env.docker up -d --force-recreate backend
   ```
2. Build dan jalankan seluruh layanan (migrasi skema berjalan otomatis):
   ```powershell
   docker compose --env-file .env.docker up -d --build
   ```
3. Isi database dengan data demo 1 tahun:
   ```powershell
   docker compose --env-file .env.docker exec backend node dist/database/seed.js
   ```
4. Buka frontend di `http://localhost:8080` (API di `http://localhost:5001`, PostgreSQL Docker di `localhost:5433`).
5. Hentikan layanan tanpa menghapus data:
   ```powershell
   docker compose --env-file .env.docker down
   ```

Untuk menyalin database lokal ke volume Docker, jalankan `docker compose --env-file .env.docker up -d db`, lalu `.\scripts\restore-current-db-to-docker.ps1`, kemudian jalankan langkah 2.

---

## 5. Ringkasan Endpoint Inti

Base URL: `http://localhost:5000/api/v1`

| Method | Endpoint | Hak Akses | Keterangan |
|---|---|---|---|
| `GET` | `/health` | Publik | Status uptime server EWS |
| `POST` | `/api/v1/auth/login` | Publik | Autentikasi JWT & refresh token (lockout 15m jika 5x gagal) |
| `POST` | `/api/v1/auth/refresh` | Publik | Perpanjangan access token |
| `GET` | `/api/v1/auth/me` | Semua Peran | Profil akun pengguna yang sedang login |
| `GET` | `/api/v1/students/me/risk` | `MAHASISWA` | Skor total, gauge status, 4 pilar, milestone, yudisium, & action plan pribadi |
| `GET` | `/api/v1/students/me/report/pdf` | `MAHASISWA` | Unduh PDF Laporan Status Kelulusan EWS pribadi + lampiran Kartu Bimbingan TA |
| `GET` | `/api/v1/students/me/kartu-bimbingan/pdf` | `MAHASISWA` | Unduh PDF Kartu Bimbingan Tugas Akhir (standalone) |
| `GET` | `/api/v1/advisees` | `DOSEN_WALI` | Matriks mahasiswa perwalian aktif (cakupan `DOSEN_WALI`) |
| `GET` | `/api/v1/doswal/laporan-konseling?tahun=2026&triwulan=4` | `DOSEN_WALI` | Ringkasan, prioritas mahasiswa berisiko, & riwayat konseling triwulanan |
| `GET` | `/api/v1/doswal/laporan-konseling/pdf?tahun=2026&triwulan=4` | `DOSEN_WALI` | Unduh PDF Laporan Perwalian & Konseling Triwulanan |
| `GET` | `/api/v1/dosbing/mahasiswa` | `DOSBING_TA` | Mahasiswa bimbingan TA aktif, milestone, progres bimbingan, dan risiko |
| `GET` | `/api/v1/dosbing/bimbingan` | `DOSBING_TA` | Riwayat sesi bimbingan TA (termasuk `jam_mulai`, `jam_selesai`, & status milestone) |
| `POST` | `/api/v1/dosbing/bimbingan` | `DOSBING_TA` | Catat sesi bimbingan TA (wajib `jam_mulai` & `jam_selesai`), update progres/milestone, recalculate risiko, & audit |
| `GET` | `/api/v1/dosbing/bimbingan/:nim` | `DOSBING_TA` | Riwayat bimbingan per mahasiswa bimbingan aktif |
| `GET` | `/api/v1/dosbing/bimbingan/:nim/kartu-bimbingan/pdf` | `DOSBING_TA` | Unduh PDF Kartu Bimbingan Tugas Akhir untuk 1 mahasiswa |
| `GET` | `/api/v1/dosbing/report/pdf` | `DOSBING_TA` | Unduh PDF Laporan Bimbingan TA Terintegrasi (rekap + konseling TA + Kartu Bimbingan tiap mahasiswa) |
| `POST` | `/api/v1/dosbing/counseling` | `DOSBING_TA` | Catat konseling tindak lanjut TA (`jenis_konseling = 'TA'`) |
| `GET` | `/api/v1/students/:id/risk` | Sesuai Scoping RBAC | Detail pemicu, presensi, UKT (BRL-14), & skor risiko |
| `GET` | `/api/v1/students/:id/milestones` | Sesuai Scoping RBAC | Milestone TA, status macet $> 30$ hari, validasi $\ge 8$ bimbingan |
| `POST` | `/api/v1/students/:id/counseling` | `DOSEN_WALI` | Mencatat hasil konseling akademik (append-only) |
| `PATCH` | `/api/v1/action-plans/:id` | Mhs / Dosen / Sekretaris Pimpinan | Memperbarui status pelaksanaan action plan |
| `GET` | `/api/v1/escalations` | Dosen / Kaprodi / Sekretaris Pimpinan | Antrean kasus aktif (`MERAH`/`KUNING`) & riwayat eskalasi |
| `PATCH` | `/api/v1/escalations/:id` | Kaprodi / Dosen Wali / Sekretaris Pimpinan | Mencatat tindak lanjut kasus eskalasi (catatan wajib diisi) |
| `GET` | `/api/v1/analytics/ktw` | `KAPRODI`, `SEKRETARIS_PIMPINAN` | Kesehatan KTW prodi, tren semester, & bottleneck analytics |
| `GET` | `/api/v1/reports/export?format=pdf` | `KAPRODI`, `SEKRETARIS_PIMPINAN` | Ekspor PDF Laporan Eksekutif Kesehatan KTW, grafik vektor, sebaran angkatan, pemicu utama, eskalasi, & Red Alert |
| `GET` | `/api/v1/config` | `SEKRETARIS_PIMPINAN`, `KAPRODI` | Membaca konfigurasi bobot, ambang batas, jadwal scan, N, M |
| `PUT` | `/api/v1/config` | `SEKRETARIS_PIMPINAN` | Mengubah bobot, ambang batas (`BATAS_KUNING`, `BATAS_MERAH`), `JADWAL_SCAN`, dan parameter eskalasi |
| `POST` | `/api/v1/scans` | `SEKRETARIS_PIMPINAN` | Menjalankan pemindaian manual (202 Accepted) |
| `GET` | `/api/v1/audit-logs` | `SEKRETARIS_PIMPINAN` | Jejak audit aktivitas pengguna (append-only) |
| `GET` | `/api/v1/audit-logs/health` | `SEKRETARIS_PIMPINAN` | Status kesehatan dinamis layanan (Scanner, WhatsApp API, Email SMTP) |
| `GET` | `/api/v1/audit-logs/report/pdf` | `SEKRETARIS_PIMPINAN` | Unduh PDF Laporan Tata Kelola, Kesehatan Sistem & Audit Log EWS |
| `GET` | `/api/v1/integration/analytics/aggregate` | API Key | Data agregat untuk University Dashboard |
| `GET` | `/api/v1/integration/students/at-risk-courses` | API Key | Daftar mahasiswa berisiko untuk Smart Scheduling |
| `POST` | `/api/v1/integration/webhooks/ai-advisor` | HMAC Signature | Menerima rekomendasi action plan dari AI Advisor |
