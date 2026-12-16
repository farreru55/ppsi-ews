# SOFTWARE DESIGN DOCUMENT (SDD)
## Early Warning System (EWS) Keterlambatan Kelulusan Mahasiswa

| Atribut Dokumen | Keterangan |
| :--- | :--- |
| **Nama Sistem** | Early Warning System (EWS) Keterlambatan Kelulusan Mahasiswa |
| **Institusi** | Program Studi S1 Sistem Informasi, Fakultas Teknologi dan Informatika, Universitas Dinamika |
| **Tim Pengembang** | Kelompok Izin Tampil (Kelas P1 — Proyek Pengembangan Sistem Informasi) |
| **Dokumen Acuan** | BRD EWS v2.0, Proposal EWS v2.0, dan SRS EWS v2.0 |
| **Versi / Tahun** | Revisi 2.0 (Selaras Implementasi `schema.sql` & Arsitektur Aktual) — 2026 |

---

# A. DESAIN DATA

## A.1 Gambaran Umum dan Prinsip Desain
Basis data EWS dibangun menggunakan **PostgreSQL 18** dengan desain relasional ramping sebanyak **18 tabel** (penyederhanaan dari rancangan awal 22 tabel agar 100% selaras dengan fitur frontend dan proses bisnis tanpa redundansi *view*/*materialized view*). Prinsip desain utama:
1. **Normalisasi 3NF** untuk mencegah anomali data master (`program_studi`, `mahasiswa`, `dosen`, `users`, `roles`).
2. **Integritas Referensial & Validasi Domain** melalui *Foreign Key*, `CHECK constraint`, dan `UNIQUE constraint`.
3. **Imutabilitas Audit & Log (BRL-16)** ditegakkan pada level database melalui *trigger* `prevent_ews_log_mutation()` pada `counseling_log`, `bimbingan_log`, dan `audit_log`.
4. **Privasi Finansial (BRL-14)**: Tabel `mahasiswa` hanya menyimpan `status_ukt` (`LUNAS`/`MENUNGGAK`) dan flag `memblokir_pendaftaran`, tanpa nominal tagihan.

---

## A.2 Daftar Entitas (18 Tabel)

| No | Nama Tabel | Kelompok | Deskripsi Singkat |
| :---: | :--- | :--- | :--- |
| 1 | `program_studi` | Master & Akses | Data program studi dan fakultas. |
| 2 | `roles` | Master & Akses | Daftar 5 peran RBAC (`MAHASISWA`, `DOSEN_WALI`, `DOSBING_TA`, `KAPRODI`, `SEKRETARIS_PIMPINAN`). |
| 3 | `mahasiswa` | Master & Akses | Data akademik, SSKM, TOEFL, bebas pustaka, presensi, status UKT, dan kontak mahasiswa. |
| 4 | `dosen` | Master & Akses | Data dosen (Dosen Wali, Dosbing TA, Kaprodi) dan kontak. |
| 5 | `users` | Master & Akses | Akun login aplikasi beserta *password hash* (`bcryptjs`), referensi `nim`/`nidn`, dan `last_login`. |
| 6 | `user_roles` | Master & Akses | Tabel penghubung *many-to-many* antara `users` dan `roles`. |
| 7 | `relasi_bimbingan` | Akademik & TA | Relasi aktif mahasiswa dengan `DOSEN_WALI` atau `DOSBING_TA` (dasar scoping BRL-13). |
| 8 | `tugas_akhir` | Akademik & TA | Data Tugas Akhir mahasiswa (`judul`, `jml_perpanjangan`, `bimbingan_terverifikasi`, `hari_tanpa_bimbingan`). |
| 9 | `ta_milestone` | Akademik & TA | 6 tahapan milestone TA (`Proposal`, `Sempro`, `Bimbingan`, `Semhas`, `Sidang`, `Yudisium`). |
| 10 | `bimbingan_log` | Akademik & TA | Riwayat sesi bimbingan TA yang dicatat Dosbing TA (**append-only**). |
| 11 | `scan_run` | Risiko & Tindak Lanjut | Riwayat eksekusi pemindaian risiko (`TENGAH`, `AKHIR`, `ULANG`, `MANUAL`). |
| 12 | `risk_score` | Risiko & Tindak Lanjut | Skor 4 pilar, `skor_total`, `perubahan_skor`, `status`, dan `pemicu_utama` per scan. |
| 13 | `notification_log` | Risiko & Tindak Lanjut | Log pengiriman notifikasi `WHATSAPP` / `EMAIL` (`TERKIRIM`, `FALLBACK_EMAIL_SENT`, `GAGAL`). |
| 14 | `action_plan` | Risiko & Tindak Lanjut | Daftar langkah perbaikan mahasiswa yang dapat dicentang (`selesai`). |
| 15 | `counseling_log` | Risiko & Tindak Lanjut | Catatan konseling akademik (`AKADEMIK`) dan TA (`TA`) oleh dosen (**append-only**). |
| 16 | `escalations` | Risiko & Tindak Lanjut | Antrean eskalasi mahasiswa berisiko untuk tindak lanjut Kaprodi. |
| 17 | `config_rule` | Tata Kelola | Parameter dinamis EWS (`BOBOT_*`, `BATAS_KUNING`, `BATAS_MERAH`, `N_HARI`, `M_HARI`). |
| 18 | `audit_log` | Tata Kelola | Rekam jejak aktivitas login, pemindaian, dan perubahan konfigurasi (**append-only**). |

---

## A.3 Entity Relationship Diagram (ERD)

```mermaid
erDiagram
    program_studi ||--o{ mahasiswa : "memiliki"
    program_studi ||--o{ dosen : "memiliki"
    program_studi ||--o{ users : "menaungi"
    mahasiswa ||--o| users : "akun_mhs"
    dosen ||--o| users : "akun_dosen"
    users ||--o{ user_roles : "memiliki"
    roles ||--o{ user_roles : "diberikan_ke"

    mahasiswa ||--o{ relasi_bimbingan : "dibimbing"
    dosen ||--o{ relasi_bimbingan : "membimbing"
    mahasiswa ||--o| tugas_akhir : "mengerjakan"
    tugas_akhir ||--o{ ta_milestone : "memiliki_tahap"
    tugas_akhir ||--o{ bimbingan_log : "mencatat"
    dosen ||--o{ bimbingan_log : "verifikasi"

    scan_run ||--o{ risk_score : "menghasilkan"
    mahasiswa ||--o{ risk_score : "dinilai"
    risk_score ||--o{ notification_log : "memicu"
    users ||--o{ notification_log : "menerima"

    mahasiswa ||--o{ action_plan : "memiliki"
    mahasiswa ||--o{ counseling_log : "dikonseling"
    dosen ||--o{ counseling_log : "mencatat"
    mahasiswa ||--o{ escalations : "dieskalasi"
    users ||--o{ audit_log : "melakukan"
```

---

## A.4 Kamus Data Ringkas (Sesuai `schema.sql`)

| Tabel | Primary Key | Foreign Key & Constraint Kunci | Kolom Utama Lainnya |
| :--- | :--- | :--- | :--- |
| `program_studi` | `prodi_id` (SERIAL) | `kode_prodi` UNIQUE | `nama_prodi`, `fakultas` |
| `roles` | `role_id` (SMALLSERIAL) | `nama_role` UNIQUE CHECK (5 peran) | — |
| `mahasiswa` | `nim` VARCHAR(15) | `prodi_id` FK; CHECK `ipk` 0–4; CHECK `status_ukt` IN (`LUNAS`, `MENUNGGAK`) | `nama`, `angkatan`, `semester`, `sisa_masa_studi`, `sks_lulus`, `jml_nilai_e`, `ket_nilai_e`, `skor_toefl`, `poin_sskm`, `memblokir_pendaftaran`, `bebas_pustaka`, `presensi_terendah`, `status_aktif`, `no_wa`, `email` |
| `dosen` | `nidn` VARCHAR(20) | `prodi_id` FK | `nama`, `email`, `no_wa` |
| `users` | `user_id` (BIGSERIAL) | `username` UNIQUE; `nim` UNIQUE FK; `nidn` UNIQUE FK; `prodi_id` FK | `password_hash`, `nama`, `is_aktif`, `last_login` |
| `user_roles` | `(user_id, role_id)` | `user_id` FK CASCADE, `role_id` FK CASCADE | — |
| `relasi_bimbingan` | `relasi_id` (BIGSERIAL) | `nim` FK, `nidn` FK; CHECK `jenis` IN (`DOSEN_WALI`, `DOSBING_TA`) | `is_aktif` (unique partial index saat `TRUE`) |
| `tugas_akhir` | `ta_id` (BIGSERIAL) | `nim` UNIQUE FK | `judul`, `jml_perpanjangan`, `bimbingan_terverifikasi`, `bimbingan_minimal` (default 8), `hari_tanpa_bimbingan` |
| `ta_milestone` | `milestone_id` (BIGSERIAL) | `ta_id` FK CASCADE; UNIQUE `(ta_id, urutan)`; CHECK `status` IN (`SELESAI`, `AKTIF`, `MENUNGGU`) | `urutan`, `tahap`, `durasi`, `keterangan` |
| `bimbingan_log` | `bimbingan_id` (BIGSERIAL) | `ta_id` FK, `nidn` FK; Trigger *append-only* | `tgl_bimbingan`, `topik`, `catatan`, `milestone_diperbarui`, `tahap_milestone`, `created_at` |
| `scan_run` | `scan_id` (BIGSERIAL) | CHECK `jenis` (`TENGAH`, `AKHIR`, `ULANG`, `MANUAL`); CHECK `status` (`BERJALAN`, `SELESAI`, `GAGAL`) | `waktu_mulai`, `waktu_selesai`, `jml_mahasiswa` |
| `risk_score` | `risk_id` (BIGSERIAL) | `scan_id` FK, `nim` FK; UNIQUE `(scan_id, nim)`; CHECK `skor_total` 0–100; CHECK `status` (`HIJAU`, `KUNING`, `MERAH`) | `skor_ta`, `skor_akademik`, `skor_sskm`, `skor_keuangan`, `perubahan_skor`, `pemicu_utama`, `detail_pilar` (JSONB), `tgl_hitung` |
| `notification_log` | `notif_id` (BIGSERIAL) | `risk_id` FK, `penerima_user_id` FK; CHECK `kanal` (`WHATSAPP`, `EMAIL`); CHECK `status_kirim` (`TERKIRIM`, `GAGAL`, `FALLBACK_EMAIL_SENT`) | `isi_pesan`, `waktu_kirim`, `jml_percobaan` |
| `action_plan` | `plan_id` (BIGSERIAL) | `nim` FK; CHECK `tag_type` (`danger`, `warning`, `success`) | `judul`, `deskripsi`, `tag`, `selesai`, `tgl_dibuat` |
| `counseling_log` | `konseling_id` (BIGSERIAL) | `nim` FK, `nidn` FK; CHECK `jenis_konseling` (`AKADEMIK`, `TA`); Trigger *append-only* | `tanggal`, `target`, `kendala`, `rekomendasi`, `created_at` |
| `escalations` | `esc_id` (BIGSERIAL) | `nim` FK | `hari`, `pemicu`, `keterangan`, `ditindaklanjuti`, `catatan_kaprodi`, `created_at`, `updated_at` |
| `config_rule` | `config_id` (SERIAL) | `parameter` UNIQUE | `nilai` NUMERIC(8,2), `updated_at` |
| `audit_log` | `audit_id` (BIGSERIAL) | `user_id` FK; CHECK `badge_type` (`success`, `warning`, `danger`); Trigger *append-only* | `username`, `kategori`, `aktivitas`, `kanal`, `status`, `waktu` |

---

## A.5 Integritas Data, Trigger, Indeks, & Estimasi Volume

### 1. Trigger Append-Only (BRL-16)
Fungsi `prevent_ews_log_mutation()` menolak setiap operasi `UPDATE` dan `DELETE` pada 3 tabel log:
- `counseling_log_append_only` (`BEFORE UPDATE OR DELETE ON counseling_log`)
- `bimbingan_log_append_only` (`BEFORE UPDATE OR DELETE ON bimbingan_log`)
- `audit_log_append_only` (`BEFORE UPDATE OR DELETE ON audit_log`)

### 2. Desain Indeks (7 Indeks Aktual)
| Nama Indeks | Tabel & Kolom | Tujuan Optimasi |
| :--- | :--- | :--- |
| `idx_risk_nim_tgl` | `risk_score (nim, tgl_hitung DESC)` | Ambil skor risiko terbaru mahasiswa dengan cepat |
| `idx_relasi_nidn` | `relasi_bimbingan (nidn) WHERE is_aktif = TRUE` | Pencarian cepat bimbingan aktif dosen |
| `idx_relasi_nidn_jenis` | `relasi_bimbingan (nidn, jenis, nim) WHERE is_aktif = TRUE` | Validasi scoping RBAC (`DOSEN_WALI` / `DOSBING_TA`) |
| `idx_relasi_bimbingan_active_unique` | UNIQUE `relasi_bimbingan (nim, nidn, jenis) WHERE is_aktif = TRUE` | Mencegah duplikasi relasi bimbingan aktif |
| `idx_counseling_nidn_tanggal` | `counseling_log (nidn, tanggal DESC)` | Laporan Konseling Triwulan Dosen Wali |
| `idx_bimbingan_ta_tanggal` | `bimbingan_log (ta_id, tgl_bimbingan DESC)` | Riwayat bimbingan TA terbaru per mahasiswa |
| `idx_audit_waktu` | `audit_log (waktu DESC)` | Paging cepat panel *Audit Log* Sekretaris Pimpinan |

### 3. Keamanan, Retensi, & Estimasi Volume
- **Keamanan**: Password di-hash dengan `bcryptjs`, koneksi DB memakai *parameterized queries* (`pg`) untuk mencegah SQL Injection, dan kredensial disimpan pada `.env` / `.env.docker`.
- **Retensi & Backup**: Data historis `risk_score`, `counseling_log`, `bimbingan_log`, dan `audit_log` disimpan minimal 5 tahun akademik dengan backup harian `pg_dump` pada volume persisten `ews_postgres_data`.
- **Estimasi Volume**: Untuk 3.000 mahasiswa aktif dengan pemindaian berkala, pertumbuhan data diperkirakan ±150–300 MB/tahun sehingga kapasitas 160 GB SSD sangat memadai untuk jangka panjang.

---

# B. DESAIN ARSITEKTUR

## B.1 Gambaran Arsitektur Sistem
Sistem EWS menerapkan **4-Layer Modular Client-Server Architecture** yang dikemas menggunakan **Docker Compose** (4 kontainer: `frontend`, `backend`, `migrate`, dan `db`):
1. **Presentation Layer (`frontend`)**: Aplikasi *Single Page Application* (SPA) berbasis React 19 + Vite 8 + Tailwind CSS v4 + Recharts 3, disajikan melalui Nginx yang sekaligus bertindak sebagai *reverse proxy* `/api/v1` ke backend.
2. **Application Layer (`backend`)**: Server REST API berbasis Node.js + Express.js 4 + TypeScript 5.8 yang disusun secara modular berdasarkan domain (`auth`, `students`, `doswal`, `dosbing`, `action-plans`, `escalations`, `analytics`, `configuration`, `scans`, `audit`, `notifications`, `risk`, `integration`), dilengkapi middleware (`authenticate`, `requireRoles`, `checkStudentScope`, `checkLoginLockout`, `requireApiKey`, `errorHandler`) dan scheduler (`node-cron`).
3. **Data Layer (`db` & `migrate`)**: PostgreSQL 18 dengan migrasi otomatis (`dist/database/migrate.js`) sebelum server API mulai berjalan.
4. **Integration Layer**: Adapter komunikasi keluar (**Fonnte API** untuk WhatsApp & **Nodemailer SMTP** untuk *failover* Email) serta gerbang API Key & Webhook HMAC untuk ekosistem Smart University.

---

## B.2 Diagram Arsitektur Sistem

```mermaid
flowchart TB
    subgraph Client["Presentation Layer (Browser)"]
        UI1[MahasiswaDashboard]
        UI2[DosenDashboard]
        UI3[DosbingDashboard]
        UI4[KaprodiDashboard]
        UI5[AdminDashboard / SekPim]
    end

    subgraph Proxy["Frontend Container (Nginx)"]
        NGX[Nginx Static SPA + Reverse Proxy /api/v1]
    end

    subgraph App["Application Layer (Node.js + Express + TypeScript)"]
        MW[Middlewares: CORS, Request-ID, JWT Auth, RBAC, Scope, Lockout, Zod]
        MOD[REST Modules: Auth, Students, Doswal, Dosbing, ActionPlan, Escalations, Analytics/PDF, Config, Scans, Audit/Health, Integration]
        ENG[Core Engines: RiskService, NotificationService, EscalationService]
        CRON[Scheduler node-cron: Scan 02:00 WIB & Escalation 08:00 Hari Kerja]
    end

    subgraph Data["Data Layer (PostgreSQL 18)"]
        DB[(ews_db: 18 Tabel + 3 Trigger Append-Only + 7 Indeks)]
    end

    subgraph External["Integration Layer (Layanan Eksternal)"]
        WA[WhatsApp Gateway: Fonnte API]
        SMTP[Email Failover: SMTP Nodemailer]
        SU[Smart University: University Dashboard, Smart Scheduling, AI Advisor]
    end

    Client -->|HTTPS| NGX
    NGX -->|/api/v1/*| MW
    MW --> MOD
    MOD --> ENG
    CRON --> ENG
    MOD --> DB
    ENG --> DB
    ENG -->|Utama| WA
    ENG -->|Failover jika WA gagal| SMTP
    SU <-->|API Key / HMAC Webhook| MOD
```

---

## B.3 Alur Interaksi Antar-Komponen Utama
1. **Alur Autentikasi & Akses Dashboard**: Browser mengirim `POST /api/v1/auth/login` → melewati `checkLoginLockout` → `AuthController` memverifikasi hash `bcryptjs` di `users` → menerbitkan JWT Access Token (15m) & Refresh Token (7d) → React memuat komponen dashboard sesuai peran (`MahasiswaDashboard`, `DosenDashboard`, `DosbingDashboard`, `KaprodiDashboard`, atau `AdminDashboard`).
2. **Alur Pemindaian Risiko & Failover Notifikasi**: `node-cron` (02:00 WIB) atau Sekretaris Pimpinan (`POST /api/v1/scans`) memanggil `RiskService.runScan()` → membaca bobot & threshold dari `config_rule` → menghitung skor 4 pilar seluruh mahasiswa aktif → menyimpan ke `risk_score` → bila status berubah menjadi `KUNING`/`MERAH`, memanggil `NotificationService.sendNotificationWithFailover()` → mencoba **Fonnte API**; jika gagal otomatis mengirim via **Nodemailer SMTP** → mencatat hasil ke `notification_log` dan ringkasan scan ke `audit_log`.
3. **Alur Tindak Lanjut & Pelaporan**: Dosen Wali mencatat konseling (`POST /api/v1/students/:id/counseling`) dan mengunduh PDF triwulan (`GET /api/v1/doswal/laporan-konseling/pdf`); Dosbing TA mencatat bimbingan & memajukan milestone (`POST /api/v1/dosbing/bimbingan`); Kaprodi menindaklanjuti eskalasi (`PATCH /api/v1/escalations/:id`) dan mengekspor laporan PDF (`GET /api/v1/reports/export`).

---

## B.4 Ringkasan Teknologi & Deployment

| Komponen | Teknologi / Layanan | Konfigurasi / Port |
| :--- | :--- | :--- |
| **Frontend SPA** | React 19, Vite 8, Tailwind CSS v4, Recharts 3, Lucide React | Container `frontend` (Nginx port `80` → host `8080`) |
| **Backend REST API** | Node.js, Express.js 4, TypeScript 5.8, Zod, JWT, `node-cron`, `pdfkit` | Container `backend` (port `5000` → host `5001`, health `/health`) |
| **Database** | PostgreSQL 18 Alpine (`pg`) | Container `db` (port `5432` → host `5433`, volume `ews_postgres_data`) |
| **Migrasi Otomatis** | `node dist/database/migrate.js` | Container `migrate` (berjalan otomatis sebelum `backend`) |
| **WhatsApp & Email** | Fonnte API (`https://api.fonnte.com/send`) + Nodemailer SMTP | Variabel lingkungan `WHATSAPP_API_TOKEN`, `SMTP_HOST/PORT/USER/PASS/FROM` |
