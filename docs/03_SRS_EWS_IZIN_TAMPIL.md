# SOFTWARE REQUIREMENTS SPECIFICATION (SRS)
## Early Warning System (EWS) Keterlambatan Kelulusan Mahasiswa

| Atribut Dokumen | Keterangan |
| :--- | :--- |
| **Nama Sistem** | Early Warning System (EWS) Keterlambatan Kelulusan Mahasiswa |
| **Institusi** | Program Studi S1 Sistem Informasi, Fakultas Teknologi dan Informatika, Universitas Dinamika |
| **Tim Pengembang** | Kelompok Izin Tampil (Kelas P1 — Proyek Pengembangan Sistem Informasi) |
| **Dokumen Acuan** | BRD EWS Revisi 2.0 & Proposal EWS Revisi 2.0 |
| **Versi / Tahun** | Revisi 2.0 (Selaras Implementasi Sistem) — 2026 |

---

## 1. Pendahuluan

### 1.1 Tujuan Dokumen & Sistem
Dokumen *Software Requirements Specification* (SRS) ini menjabarkan kebutuhan fungsional, antarmuka eksternal, dan kebutuhan non-fungsional **Early Warning System (EWS) Keterlambatan Kelulusan Mahasiswa** secara rinci agar selaras antara kebutuhan bisnis (BRD), rancangan teknis (SDD), dan implementasi perangkat lunak. Sistem bertujuan mendeteksi risiko keterlambatan kelulusan (LTTW) lebih dini, mengotomasi peringatan dan eskalasi, serta menyediakan dashboard pemantauan berbasis peran.

### 1.2 Pembaca Dokumen
Dokumen ini ditujukan bagi pemangku kepentingan proyek: Pimpinan Prodi/Universitas (validasi ruang lingkup), Project Manager & Product Owner (acuan *backlog*), Developer Frontend/Backend/Database (pedoman implementasi), serta Quality Assurance (acuan skenario uji dan UAT).

### 1.3 Batasan Proyek
- **In-Scope**: Autentikasi JWT & *login lockout*, RBAC 5 peran, *Risk Scoring Engine* 4 pilar, pelacakan 6 milestone TA & log bimbingan, validasi prasyarat yudisium, checklist *Action Plan*, notifikasi WhatsApp (Fonnte) dengan *failover* Email SMTP (Nodemailer), eskalasi berjenjang, laporan PDF (Kaprodi & Doswal), konfigurasi aturan dinamis, pemantauan kesehatan layanan, *audit log* (*append-only*), serta REST API & Webhook Smart University.
- **Out-of-Scope**: Transaksi pembayaran UKT, pengubahan nilai/KRS secara langsung, aplikasi mobile native, serta pemblokiran layanan akademik otomatis tanpa keputusan dosen/pimpinan.

### 1.4 Referensi
1. *Business Requirements Document (BRD) EWS Keterlambatan Kelulusan Mahasiswa* — Revisi 2.0 (Kelompok Izin Tampil, 2026).
2. *Proposal Pengembangan Sistem EWS Keterlambatan Kelulusan Mahasiswa* — Revisi 2.0 (Kelompok Izin Tampil, 2026).
3. Standar IEEE Std 830-1998 (*Recommended Practice for Software Requirements Specifications*).

---

## 2. Deskripsi Umum Sistem

### 2.1 Persepsi Produk & Posisi dalam Smart University
EWS merupakan aplikasi web mandiri yang beroperasi di dalam ekosistem **Smart University** Universitas Dinamika. Sistem membaca data indikator kelulusan (akademik, TA, SSKM, status UKT) untuk menghitung skor risiko, lalu memaparkan analitik agregat kepada *University Dashboard* (`GET /api/v1/integration/analytics/aggregate`), daftar mahasiswa berisiko mata kuliah ke *Smart Scheduling* (`GET /api/v1/integration/students/at-risk-courses`), dan menerima pembaruan rekomendasi dari *AI Academic Advisor* (`POST /api/v1/integration/webhooks/ai-advisor`).

### 2.2 Ringkasan Fitur Produk
1. **Multi-Factor Risk Scoring Engine** (4 pilar berbobot + aturan *override*).
2. **Pelacakan 6 Milestone TA & Log Bimbingan TA** (oleh Dosen Pembimbing TA).
3. **Pemantauan Presensi & Validasi Prasyarat Kelulusan Yudisium** (Nilai E, TOEFL, SSKM, Bebas Pustaka, UKT).
4. **Dashboard Multi-Level Berbasis 5 Peran** (Mahasiswa, Dosen Wali, Dosbing TA, Kaprodi, Sekretaris Pimpinan).
5. **Notifikasi Multi-Kanal dengan Failover (WA Fonnte → Email SMTP) & Eskalasi Berjenjang**.
6. **Pelaporan PDF, Konfigurasi Aturan Dinamis, System Health, dan Audit Log (*Append-Only*)**.

### 2.3 Karakteristik Pengguna & Matriks Hak Akses (RBAC)
Sistem menerapkan autentikasi JWT dan otorisasi berbasis 5 peran (`MAHASISWA`, `DOSEN_WALI`, `DOSBING_TA`, `KAPRODI`, `SEKRETARIS_PIMPINAN`):

| Fitur / Modul | `MAHASISWA` | `DOSEN_WALI` | `DOSBING_TA` | `KAPRODI` | `SEKRETARIS_PIMPINAN` |
| :--- | :---: | :---: | :---: | :---: | :---: |
| Dashboard Risiko & Action Plan Pribadi | R / U (Action Plan) | - | - | - | - |
| Daftar & Detail Risiko Mahasiswa Perwalian | - | R (Scoping) | - | R (Prodi) | - |
| Konseling Akademik & Laporan Triwulan PDF | - | C / R / Export | - | R | R |
| Daftar Bimbingan TA, Log Bimbingan & Konseling TA | - | - | C / R (Scoping) | - | - |
| Analitik KTW, Bottleneck TA & Ekspor PDF Prodi | - | - | - | R / Export | R / Export |
| Antrean & Tindak Lanjut Eskalasi | - | R / U | R | R / U | R / U |
| Konfigurasi Parameter EWS & Scan Manual | - | - | - | R (Config) | C / R / U |
| Pemantauan System Health & Audit Log | - | - | - | - | R (*Append-Only*) |

*Keterangan: C = Create, R = Read, U = Update, Scoping = terbatas pada relasi bimbingan aktif (`relasi_bimbingan`).*

### 2.4 Lingkungan Operasi
- **Frontend**: React 19 (JSX), Vite 8, Tailwind CSS v4, Recharts 3, Lucide React (disajikan melalui Nginx).
- **Backend**: Node.js, Express.js 4, TypeScript 5.8, `pg`, `bcryptjs`, `jsonwebtoken`, `zod`, `node-cron`, `nodemailer`, `pdfkit`.
- **Database**: PostgreSQL 18 (18 tabel relasional, 3 *trigger append-only*, 7 indeks).
- **Deployment**: Docker Compose (`db`, `migrate`, `backend`, `frontend`) atau lingkungan lokal (Laragon PostgreSQL + Vite).

### 2.5 Batasan Desain & Implementasi (Business Rules)
Seluruh modul wajib menegakkan 16 aturan bisnis (**BRL-01** hingga **BRL-16**) yang ditetapkan pada BRD, dengan penegakan kunci sebagai berikut:
- **BRL-02 & BRL-03**: Bobot default `BOBOT_TA=40`, `BOBOT_AKADEMIK=30`, `BOBOT_SSKM=15`, `BOBOT_KEUANGAN=15`; ambang batas default `BATAS_KUNING=40`, `BATAS_MERAH=70`.
- **BRL-04, BRL-05, BRL-06, BRL-08, BRL-09**: `sisa_masa_studi <= 1` langsung `MERAH`; `sisa_masa_studi <= 2`, `presensi_terendah < 75`, `hari_tanpa_bimbingan > 30`, atau (`status_ukt='MENUNGGAK'` & `memblokir_pendaftaran=TRUE`) minimal `KUNING`.
- **BRL-13 & BRL-14**: Scoping ketat per relasi bimbingan (`checkStudentScope`) dan privasi keuangan tanpa nominal rupiah.
- **BRL-16**: Imutabilitas log (`counseling_log`, `bimbingan_log`, `audit_log`) ditegakkan langsung melalui *database trigger* `prevent_ews_log_mutation()`.

### 2.6 Asumsi & Ketergantungan
- Ketersediaan layanan eksternal **Fonnte API** untuk pengiriman WhatsApp dan server **SMTP** untuk *failover* email.
- Data mahasiswa aktif memiliki kontak nomor WhatsApp (`no_wa`) dan/atau alamat email (`email`) yang valid agar notifikasi dapat terkirim.

---

## 3. Spesifikasi Fitur Sistem

### 3.1 Multi-Factor Risk Scoring Engine (`RiskService`)
- **Pemicu**: Scheduler otomatis harian pukul 02:00 WIB (`node-cron`) atau pemicu manual melalui `POST /api/v1/scans` oleh `SEKRETARIS_PIMPINAN`.
- **Perhitungan Pilar (0–100)**:
  - **Skor TA**: `hari_tanpa_bimbingan` (>40 hari: +60; >30 hari: +45; >14 hari: +20), `jml_perpanjangan` (≥2: +30; =1: +15), `bimbingan_terverifikasi < 4` (+15), dibatasi maks. 100.
  - **Skor Akademik**: `presensi_terendah < 75` (+45), `jml_nilai_e > 0` (+35), `ipk < 2.75` (+25), `skor_toefl < 450` (+15), dibatasi maks. 100.
  - **Skor SSKM**: Jika `poin_sskm < 100`, skor = $\min\left(100, \text{round}\left(\frac{100 - \text{poin\_sskm}}{100} \times 150\right)\right)$.
  - **Skor Keuangan**: `MENUNGGAK` & memblokir pendaftaran = 100; `MENUNGGAK` tidak memblokir = 75; `LUNAS` = 0.
- **Skor Total**: Rata-rata berbobot berdasarkan parameter `config_rule`, menghasilkan `skor_total`, `perubahan_skor`, `status`, dan `pemicu_utama`, lalu disimpan ke `risk_score`.

### 3.2 Pelacakan Milestone TA & Bimbingan (`ta_milestone`, `bimbingan_log`)
- Melacak 6 tahap standar: `Proposal`, `Sempro`, `Bimbingan`, `Semhas`, `Sidang`, dan `Yudisium` dengan status `SELESAI`, `AKTIF`, atau `MENUNGGU`.
- Dosen Pembimbing TA mencatat sesi bimbingan (`POST /api/v1/dosbing/bimbingan`) yang memperbarui `bimbingan_terverifikasi`, mereset `hari_tanpa_bimbingan`, dan opsional memajukan status milestone TA.

### 3.3 Validasi Prasyarat Kelulusan & Action Plan
- Memvalidasi 5 prasyarat kelulusan mahasiswa: Bebas Nilai E, TOEFL ≥ 450, Poin SSKM ≥ 100, Bebas Pustaka, dan Status UKT `LUNAS`.
- Mahasiswa dapat menandai penyelesaian langkah pada checklist *Action Plan* (`PATCH /api/v1/action-plans/:id`) yang langsung tersinkronisasi dengan database.

### 3.4 Notifikasi Failover & Eskalasi Berjenjang
- **Failover Notifikasi (`NotificationService`)**: Ketika pemindaian mendeteksi perubahan status risiko menuju `KUNING` atau `MERAH`, sistem mengirim pesan via **WhatsApp (Fonnte API)**. Apabila gagal atau nomor WA tidak tersedia, sistem otomatis mengirim **Email SMTP (Nodemailer)** dengan status `FALLBACK_EMAIL_SENT`. Seluruh percobaan dicatat pada `notification_log`.
- **Eskalasi (`EscalationService`)**: Scheduler hari kerja pukul 08:00 WIB mengevaluasi mahasiswa berisiko berdasarkan `N_HARI` (default 3 hari) dan `M_HARI` (default 14 hari) serta memasukkan kasus kritis ke antrean `escalations` untuk ditindaklanjuti Kaprodi.

### 3.5 Laporan PDF, Konfigurasi, System Health & Audit Log
- **Ekspor PDF (`pdfkit`)**: Kaprodi mengunduh laporan agregat KTW & risiko prodi (`GET /api/v1/reports/export`); Dosen Wali mengunduh Laporan Konseling Triwulan (`GET /api/v1/doswal/laporan-konseling/pdf`).
- **Konfigurasi Dinamis**: Sekretaris Pimpinan mengubah bobot 4 pilar, `BATAS_KUNING`, `BATAS_MERAH`, `N_HARI`, dan `M_HARI` (`PUT /api/v1/config`); setiap perubahan otomatis dicatat ke `audit_log`.
- **System Health Dinamis**: Endpoint `GET /api/v1/audit-logs/health` menyajikan status aktual *Background Scanner* (dari `scan_run`), WhatsApp API (konfigurasi token & rasio sukses `notification_log`), dan Email API SMTP (konfigurasi SMTP & rasio sukses failover).

---

## 4. Kebutuhan Antarmuka Eksternal

### 4.1 User Interface (5 Dashboard Peran)
1. **Antarmuka Mahasiswa (`MahasiswaDashboard.jsx`)**: Kartu skor & status risiko, breakdown 4 pilar, visualisasi 6 tahap milestone TA, daftar prasyarat kelulusan, dan checklist *Action Plan*.
2. **Antarmuka Dosen Wali (`DosenDashboard.jsx`)**: Tabel mahasiswa perwalian beserta status risiko, modal detail & formulir konseling akademik, serta tab Laporan Konseling Triwulan dengan tombol unduh PDF.
3. **Antarmuka Dosen Pembimbing TA (`DosbingDashboard.jsx`)**: Daftar mahasiswa bimbingan TA, formulir catat sesi bimbingan & update milestone, riwayat bimbingan, serta formulir konseling khusus TA.
4. **Antarmuka Kaprodi (`KaprodiDashboard.jsx`)**: KPI tingkat KTW, grafik distribusi risiko & tren (Recharts), analisis *bottleneck* TA, tabel antrean eskalasi dengan catatan tindak lanjut, serta tombol ekspor laporan PDF.
5. **Antarmuka Sekretaris Pimpinan (`AdminDashboard.jsx`)**: Slider bobot 4 pilar (validasi total 100%), threshold klasifikasi, input `N_HARI`/`M_HARI`, tombol *Pindai Manual*, 3 kartu status *System Health* dinamis, dan tabel *Audit Log* (*append-only*).

### 4.2 Software Interface (REST API Aktual `/api/v1`)
| Modul | Method & Endpoint | Akses Peran / Auth | Fungsi |
| :--- | :--- | :--- | :--- |
| **Health** | `GET /health` | Publik | Cek ketersediaan backend API |
| **Auth** | `POST /api/v1/auth/login`, `POST /refresh`, `GET /me` | Publik / JWT | Login (dengan *lockout*), refresh token, profil aktif |
| **Students** | `GET /api/v1/students/me/risk` | `MAHASISWA` | Dashboard risiko, milestone, prasyarat, & action plan pribadi |
| **Students** | `GET /api/v1/students/advisees`, `GET /api/v1/advisees` | `DOSEN_WALI` | Daftar mahasiswa perwalian berisiko |
| **Students** | `GET /api/v1/students/:id/risk`, `GET /:id/milestones` | JWT + `checkStudentScope` | Detail risiko & milestone mahasiswa tertentu |
| **Students** | `GET /api/v1/students/counseling`, `POST /:id/counseling` | `DOSEN_WALI`, `KAPRODI`, `SEKRETARIS_PIMPINAN` | Riwayat & pencatatan konseling akademik |
| **Doswal** | `GET /api/v1/doswal/laporan-konseling`, `GET .../pdf` | `DOSEN_WALI` | Data & ekspor PDF Laporan Konseling Triwulan |
| **Dosbing** | `GET /api/v1/dosbing/mahasiswa`, `GET/POST /bimbingan`, `GET /bimbingan/:nim`, `POST /counseling` | `DOSBING_TA` | Daftar bimbingan TA, pencatatan sesi bimbingan, & konseling TA |
| **Action Plan** | `PATCH /api/v1/action-plans/:id` | JWT | Perbarui status selesai pada checklist *Action Plan* |
| **Escalations** | `GET /api/v1/escalations`, `PATCH /api/v1/escalations/:id` | `DOSEN_WALI`, `DOSBING_TA`, `KAPRODI`, `SEKRETARIS_PIMPINAN` | Daftar & tindak lanjut antrean eskalasi |
| **Analytics** | `GET /api/v1/analytics/ktw`, `GET /api/v1/reports/export` | `KAPRODI`, `SEKRETARIS_PIMPINAN` | Analitik KTW/bottleneck & ekspor laporan PDF |
| **Config & Scan** | `GET/PUT /api/v1/config`, `POST /api/v1/scans` | `SEKRETARIS_PIMPINAN` (`GET /config` juga `KAPRODI`) | Baca/simpan parameter EWS & picu pemindaian manual |
| **Audit & Health** | `GET /api/v1/audit-logs`, `GET /api/v1/audit-logs/health` | `SEKRETARIS_PIMPINAN` | Rekam jejak audit *append-only* & status kesehatan layanan |
| **Integration** | `GET /api/v1/integration/analytics/aggregate`, `GET .../students/at-risk-courses`, `POST .../webhooks/ai-advisor` | `X-API-Key` / HMAC | Integrasi ekosistem Smart University |

### 4.3 Hardware & Communication Interface
- **Hardware**: Server produksi minimal 4 vCPU, 8 GB RAM, 160 GB SSD; perangkat klien berupa PC/Laptop/Mobile dengan browser modern.
- **Protokol Komunikasi**:
  - Client ↔ Backend: REST JSON over HTTPS/TLS dengan `Authorization: Bearer <access_token>` dan header pelacakan `X-Request-Id`.
  - Backend → Fonnte API: `POST https://api.fonnte.com/send` (`FormData`, header `Authorization: <token>`, timeout 10 detik).
  - Backend → Email SMTP: Protokol SMTP/SMTPS (port 465/587/2525) via Nodemailer sebagai jalur *failover*.
  - Integrasi Antarmodul: API Key (`X-API-Key`) untuk *outbound pull* dan HMAC-SHA256 untuk verifikasi *inbound webhook*.

---

## 5. Kebutuhan Non-Fungsional

| Aspek | Spesifikasi Kebutuhan |
| :--- | :--- |
| **Keamanan** | Password di-hash menggunakan `bcryptjs`; autentikasi JWT (Access Token 15 menit, Refresh Token 7 hari); proteksi *brute-force* melalui `checkLoginLockout`; validasi input menggunakan `zod`; privasi finansial (BRL-14); *append-only trigger* pada tabel log (BRL-16). |
| **Kinerja** | Waktu respons rata-rata endpoint REST API < 500 ms pada beban normal; pemindaian risiko berjalan di latar belakang tanpa memblokir antarmuka pengguna; query dioptimasi dengan 7 indeks PostgreSQL. |
| **Keandalan** | Mekanisme *automatic failover* WhatsApp → Email SMTP menjamin pesan peringatan tetap terkirim bila salah satu kanal terganggu; kontainer Docker dilengkapi *healthcheck* dan kebijakan `restart: unless-stopped`. |
| **Kemudahan Penggunaan** | Antarmuka web responsif berbasis Tailwind CSS dengan kode warna intuitif (Hijau/Kuning/Merah), grafik Recharts interaktif, serta navigasi terpisah sesuai 5 peran pengguna. |
| **Skalabilitas & Ketersediaan** | Arsitektur stateless pada REST API memudahkan penskalaan horizontal di lingkungan Docker; target ketersediaan layanan ≥ 99% pada jam operasional akademik. |
