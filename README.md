# Early Warning System (EWS) Keterlambatan Kelulusan Mahasiswa

Frontend per peran dan REST API untuk sistem pendukung keputusan **Early Warning System (EWS) Keterlambatan Kelulusan Mahasiswa** Universitas Dinamika berbasis **React + Node.js + Express.js + TypeScript + PostgreSQL**.
---

## 1. Fitur Utama

- **Multi-Factor Risk Scoring Engine (BRL-01, BRL-02, BRL-03)**:
  - 4 Pilar: Tugas Akhir, Akademik, Non-Akademik/SSKM, dan Keuangan; bobot dibaca dari `config_rule`.
  - Klasifikasi Hijau/Kuning/Merah memakai ambang yang tersimpan di database.
  - Normalisasi bobot dinamis jika pilar data tidak lengkap atau mahasiswa belum mengambil TA aktif.
- **Aturan Override & Batas Bawah**:
  - **BRL-04**: TA diperpanjang $\ge 2$ semester DAN SSKM di bawah ambang batas prodi $\rightarrow$ **Merah/Red Alert** otomatis.
  - **BRL-09**: Sisa masa studi $\le 2$ semester $\rightarrow$ minimal **Kuning**.
  - **BRL-08**: Tunggakan UKT yang memblokir ujian/sidang $\rightarrow$ minimal **Kuning**.
- **Pelacakan Milestone TA & Deteksi Kemacetan (FR3, BRL-05)**:
  - Pelacakan alur: Proposal $\rightarrow$ Sempro $\rightarrow$ Bimbingan Rutin $\rightarrow$ Semhas $\rightarrow$ Sidang $\rightarrow$ Bebas Pustaka $\rightarrow$ Yudisium.
  - Validasi jumlah bimbingan dan deteksi bimbingan macet memakai parameter database.
- **Monitoring Akademik & Presensi (FR11, FR12, BRL-06)**:
  - Peringatan presensi dan alpha memakai batas yang tersimpan di database.
  - Checklist Yudisium otomatis: Bebas nilai E, skor TOEFL standar, Bebas Pustaka, kelulusan Smart Laboratory.
- **Privasi Keuangan (BRL-14)**:
  - Sistem hanya mengembalikan status `LUNAS` atau `MENUNGGAK` tanpa pernah menampilkan nominal rupiah.
- **Eskalasi Berjenjang (BRL-11)**:
  - Eskalasi Level 1 dan Level 2 memakai nilai N dan M dari database.
- **Notifikasi Multi-Kanal dengan Failover (BRL-10, FR4)**:
  - Pengiriman via WhatsApp Gateway (Fonnte/Wablas) dengan fallback otomatis ke Email SMTP (Nodemailer).
- **Akuntabilitas & Append-Only (BRL-16)**:
  - Tabel `risk_score`, `counseling_log`, dan `audit_log` diproteksi trigger PostgreSQL penolak `DELETE` dan `UPDATE`.
- **Integrasi Ekosistem Smart University (BRL-04, FR10)**:
  - Outbound Webhook ke AI Academic Advisor dengan tanda tangan HMAC-SHA256 (`risk.threshold_reached`).
  - Webhook Receiver dari AI Academic Advisor untuk memasukkan rekomendasi action plan.
  - Inbound REST API untuk Smart Scheduling (`/integration/students/at-risk-courses`) dan University Dashboard (`/integration/analytics/aggregate`).

---

## 2. Struktur Proyek

```
ews-dinamika/
├── frontend/
│   └── src/pages/                  # Dashboard per peran
├── src/
│   ├── config/
│   │   ├── database.ts             # Pool koneksi pg & query helper
│   │   └── environment.ts          # Typed environment variables
│   ├── database/
│   │   ├── schema.sql              # Tabel, view analitik, dan trigger PostgreSQL
│   │   ├── migrate.ts              # Script eksekusi DDL migrasi
│   │   ├── verify-data.ts          # Pemeriksaan jumlah record; tidak mengubah data
│   │   └── seed.ts                 # Seed sintetis eksplisit untuk database simulasi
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

## 3. Pengguna dan sumber data

Login dan profil diambil dari tabel `users`, `user_roles`, `mahasiswa`, dan `dosen`. Frontend tidak menyediakan akun demo atau kredensial bawaan. Dashboard peran hanya menampilkan data yang tersedia di PostgreSQL.

---

## 4. Cara Menjalankan

### Persyaratan:
- Node.js v18+ (teruji pada Node.js v26)
- PostgreSQL 14+ (teruji pada PostgreSQL 18 di `localhost:5432`)

### Langkah Menjalankan:
1. Pastikan PostgreSQL berjalan dan database `ews_db` telah dibuat.
2. Atur kredensial PostgreSQL dan rahasia aplikasi melalui environment lokal. Jangan commit file `.env`.
3. Jalankan migrasi basis data:
   ```bash
   npm run migrate
   ```
4. Periksa data yang telah dimuat oleh sistem sumber:
   ```bash
   npm run check:data
   ```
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

7. Jalankan frontend pada terminal lain:
   ```bash
   cd frontend
   npm run dev
   ```

### Database simulasi

Seed berikut hanya untuk simulasi lokal. **Jangan arahkan ke database kerja atau produksi.** Buat database PostgreSQL baru khusus simulasi, dengan nama yang mengandung `sim` (misalnya `ews_simulation`), lalu atur `DB_NAME` dan kredensialnya di environment lokal. Setelah database kosong dimigrasikan, jalankan seed dengan opt-in eksplisit dan password akun demo dari environment:

```bash
npm run migrate
EWS_ALLOW_SIMULATION_SEED=true SIMULATION_SEED_PASSWORD='password-lokal-anda' npm run seed:sim
npm run check:data
```

Seed menolak `NODE_ENV=production`, nama database tanpa `sim`, serta database terisi yang belum mempunyai marker seed simulasi. Seed dapat dijalankan ulang pada database simulasi yang sudah ditandai. Untuk menguji tanpa menyimpan perubahan, tambahkan `SIMULATION_SEED_DRY_RUN=true` pada perintah seed.

Akun simulasi yang dibuat: `demo.admin`, `demo.kaprodi`, `demo.koordta`, `demo.dosen`, serta `SIM202600001` sampai `SIM202600004` untuk mahasiswa. Semuanya memakai nilai `SIMULATION_SEED_PASSWORD` yang sama. Nilai ini tidak disimpan di source code; jangan gunakan password akun nyata.

## 5. Data yang harus tersedia

Pemindaian tidak menggunakan nilai aturan bawaan dari kode. Parameter berikut harus diisi pada `config_rule` untuk cakupan global atau program studi sebelum menjalankan scan: `BOBOT_TA`, `BOBOT_AKADEMIK`, `BOBOT_SSKM`, `BOBOT_KEUANGAN`, `BATAS_KUNING`, `BATAS_MERAH`, `PRESENSI_MIN`, `ALPHA_MAKS`, `BIMBINGAN_MIN`, `BIMBINGAN_MACET_HARI`, `PERPANJANGAN_TA_OVERRIDE`, `SISA_MASA_STUDI_MIN`, `SSKM_MIN`, `TOEFL_MIN`, `SCORE_TA_BIMBINGAN_MACET`, `SCORE_TA_BIMBINGAN_KURANG`, `SCORE_TA_PERPANJANGAN`, `SCORE_TA_MILESTONE_TERLAMBAT`, `SCORE_AKADEMIK_PRESENSI_RENDAH`, `SCORE_AKADEMIK_ALPHA_TINGGI`, `SCORE_AKADEMIK_NILAI_E`, `SCORE_AKADEMIK_TOEFL_RENDAH`, `SCORE_SSKM_POIN_KURANG`, `SCORE_SSKM_EVENT_TERLEWAT`, dan `SCORE_KEUANGAN_MENUNGGAK`. Eskalasi memerlukan konfigurasi global `N_HARI` dan `M_HARI`. Scan otomatis memerlukan `SCAN_HARI` (0=minggu hingga 6=sabtu), `SCAN_JAM` (0-23), dan `SCAN_MENIT` (0-59); tanpa ketiga nilai tersebut, scan otomatis tidak dijadwalkan. Admin dapat mengatur semuanya pada halaman konfigurasi, dan perubahan jadwal berlaku tanpa restart server.

Skema saat ini belum menyimpan tanggal kelulusan/riwayat lulusan, sehingga rasio HIJAU bukan metrik kelulusan tepat waktu. `angkatan` diturunkan dari `mahasiswa.tgl_masuk`. Data action plan, konseling, notifikasi, dan aturan tidak ditampilkan sebagai contoh apabila tabel terkait kosong.

---

## 6. Ringkasan Endpoint Inti

Base URL: `http://localhost:5000/api/v1`

| Method | Endpoint | Hak Akses | Keterangan |
|---|---|---|---|
| `GET` | `/health` | Publik | Status uptime server EWS |
| `POST` | `/api/v1/auth/login` | Publik | Autentikasi JWT & refresh token (lockout 15m jika 5x gagal) |
| `POST` | `/api/v1/auth/refresh` | Publik | Perpanjangan access token |
| `GET` | `/api/v1/auth/me` | Semua Peran | Profil akun pengguna yang sedang login |
| `GET` | `/api/v1/students/me/risk` | `MAHASISWA` | Skor total, gauge status, dan 4 pilar pribadi |
| `GET` | `/api/v1/advisees` | `DOSEN_WALI`, `DOSBING_TA` | Matriks mahasiswa bimbingan at-risk (Kuning & Merah) |
| `GET` | `/api/v1/students/:id/risk` | Sesuai Scoping RBAC | Detail pemicu, riwayat tren, presensi, UKT |
| `GET` | `/api/v1/students/:id/milestones` | Sesuai Scoping RBAC | Milestone TA dan ringkasan bimbingan |
| `GET` | `/api/v1/students/:id/counseling` | Dosen terkait / mahasiswa terkait | Riwayat konseling tersimpan |
| `POST` | `/api/v1/students/:id/counseling` | Dosen Terkait | Mencatat hasil konseling (append-only) |
| `GET` | `/api/v1/notifications` | Semua Peran | Notifikasi milik pengguna aktif |
| `GET` | `/api/v1/action-plans/:id` | Mhs / Dosen / Admin | Detail action plan perbaikan |
| `PATCH` | `/api/v1/action-plans/:id` | Mhs / Dosen / Admin | Memperbarui status pelaksanaan action plan |
| `GET` | `/api/v1/escalations` | Dosen / Kaprodi / Admin | Antrean kasus Red Alert / evaluasi N & M hari |
| `PATCH` | `/api/v1/escalations/:id` | Kaprodi / Dosen / Admin | Mencatat tindak lanjut kasus eskalasi |
| `GET` | `/api/v1/analytics/ktw` | `KAPRODI`, `KOORD_TA`, `ADMIN` | Distribusi status risiko per prodi dan bottleneck TA dari data tersimpan |
| `GET` | `/api/v1/reports/export` | `KAPRODI`, `ADMIN` | Ringkasan laporan JSON dari database |
| `GET` | `/api/v1/config` | `ADMIN`, `KAPRODI` | Membaca konfigurasi bobot, ambang batas, N, M |
| `PUT` | `/api/v1/config` | `ADMIN` | Mengubah bobot & ambang batas tanpa re-deploy |
| `POST` | `/api/v1/scans` | `ADMIN` | Menjalankan pemindaian manual (202 Accepted) |
| `GET` | `/api/v1/audit-logs` | `ADMIN` | Jejak audit aktivitas pengguna (append-only) |
| `GET` | `/api/v1/integration/analytics/aggregate` | API Key | Data agregat untuk University Dashboard |
| `GET` | `/api/v1/integration/students/at-risk-courses` | API Key | Daftar mahasiswa berisiko untuk Smart Scheduling |
| `POST` | `/api/v1/integration/webhooks/ai-advisor` | HMAC Signature | Menerima rekomendasi action plan dari AI Advisor |
