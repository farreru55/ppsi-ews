# PROPOSAL PENGEMBANGAN SISTEM
## Early Warning System (EWS) Keterlambatan Kelulusan Mahasiswa

| Atribut Dokumen | Keterangan |
| :--- | :--- |
| **Judul Proyek** | Pengembangan Early Warning System (EWS) Keterlambatan Kelulusan Mahasiswa |
| **Institusi Target** | Program Studi S1 Sistem Informasi, Fakultas Teknologi dan Informatika, Universitas Dinamika |
| **Tim Pengembang** | Kelompok Izin Tampil (Kelas P1 — Proyek Pengembangan Sistem Informasi) |
| **Estimasi Durasi** | 12 Minggu (3 Bulan) |
| **Estimasi Anggaran** | Rp 42.500.000 |
| **Versi / Tahun** | Revisi 2.0 (Selaras BRD & Implementasi Sistem) — 2026 |

---

## 1. Latar Belakang Kebutuhan

Tingkat Kelulusan Tepat Waktu (KTW) mahasiswa merupakan indikator strategis mutu akademik dan akreditasi program studi di Universitas Dinamika. Hingga saat ini, pemantauan faktor-faktor penentu kelulusan—meliputi progres Tugas Akhir (TA), kinerja akademik (IPK, nilai E, presensi, TOEFL), poin kegiatan kemahasiswaan (SSKM), kelengkapan Bebas Pustaka, serta status pembayaran UKT—masih tersebar dan belum terintegrasi dalam satu mekanisme deteksi dini.

Akibatnya, hambatan kelulusan baru teridentifikasi ketika mahasiswa telah memasuki semester akhir atau menjelang batas masa studi. Oleh karena itu, diperlukan pembangunan **Early Warning System (EWS) Keterlambatan Kelulusan Mahasiswa** berbasis web yang mampu mendeteksi risiko lebih awal, mengirimkan peringatan otomatis, serta memfasilitasi tindak lanjut terukur antar pemangku kepentingan di lingkungan Smart University.

---

## 2. Ringkasan Masalah dan Kebutuhan

### 2.1 Ringkasan Masalah Utama
1. **Deteksi Risiko Terlambat**: Tidak adanya mesin perhitungan risiko terpadu membuat mahasiswa berisiko Lulus Tidak Tepat Waktu (LTTW) baru diketahui di akhir masa studi.
2. **Stagnasi Bimbingan TA**: Kemacetan bimbingan (> 30 hari tanpa bimbingan) dan belum terpenuhinya minimal 8 sesi bimbingan tidak terpantau secara sistematis.
3. **Penumpukan Prasyarat Yudisium**: Nilai E, skor TOEFL < 450, poin SSKM < 100, belum bebas pustaka, dan tunggakan UKT sering menghambat pendaftaran sidang secara mendadak.
4. **Minim Dokumentasi Intervensi & Eskalasi**: Catatan konseling akademik/TA tidak tersimpan permanen dan belum ada alur eskalasi otomatis dari Dosen Wali ke Kaprodi.

### 2.2 Ringkasan Kebutuhan Dasar Proyek
Mengacu pada *Business Requirements Document (BRD)*, sistem harus memenuhi empat kebutuhan inti:
- **BR1**: Deteksi dini risiko LTTW berbasis 4 pilar berbobot (Progres TA 40%, Akademik 30%, SSKM 15%, Keuangan 15%).
- **BR2**: Peringatan otomatis multi-kanal (WhatsApp dengan *failover* Email SMTP) dan dukungan pencatatan intervensi oleh Dosen Wali serta Dosen Pembimbing TA.
- **BR3**: Analitik KTW, pemantauan *bottleneck* TA, antrean eskalasi, ekspor laporan PDF bagi Kaprodi dan Dosen Wali, serta tata kelola konfigurasi & *audit log* bagi Sekretaris Pimpinan.
- **BR4**: Integrasi REST API & Webhook dengan ekosistem Smart University (*University Dashboard*, *Smart Scheduling*, *AI Academic Advisor*).

---

## 3. Usulan Solusi

Kelompok Izin Tampil mengusulkan pembangunan **Aplikasi Web EWS Keterlambatan Kelulusan Mahasiswa** dengan arsitektur *client-server* modern (React + Express TypeScript + PostgreSQL) yang dikemas menggunakan kontainer Docker. Sistem memindai seluruh mahasiswa aktif secara otomatis setiap hari melalui *background scheduler* (`node-cron`) maupun secara manual, mengklasifikasikan status risiko (`HIJAU`, `KUNING`, `MERAH`), serta mengirimkan notifikasi otomatis via **WhatsApp (Fonnte API)** dengan **automatic failover ke Email SMTP (Nodemailer)** jika pengiriman WhatsApp gagal.

---

## 4. Gambaran Sistem, Fitur Utama, dan Manfaat

### 4.1 Gambaran Sistem (5 Peran Pengguna)
Sistem menyediakan antarmuka berbasis peran (*Role-Based Access Control* / RBAC) yang tersegmentasi untuk **5 peran pengguna**:
1. **Mahasiswa (`MAHASISWA`)**: Dashboard skor & 4 pilar risiko, 6 tahap milestone TA, status validasi prasyarat yudisium, dan checklist *Action Plan* interaktif.
2. **Dosen Wali (`DOSEN_WALI`)**: Daftar mahasiswa perwalian berisiko, pencatatan konseling akademik (*append-only*), serta Laporan Konseling Triwulan & ekspor PDF.
3. **Dosen Pembimbing TA (`DOSBING_TA`)**: Daftar mahasiswa bimbingan TA, pencatatan sesi bimbingan TA (termasuk pembaruan tahap milestone), dan konseling khusus TA.
4. **Ketua Program Studi (`KAPRODI`)**: Dashboard eksekutif KTW, distribusi & tren risiko, analisis *bottleneck* milestone TA, antrean eskalasi mahasiswa kritis, dan ekspor laporan PDF prodi.
5. **Sekretaris Pimpinan (`SEKRETARIS_PIMPINAN`)**: Panel konfigurasi parameter EWS (bobot 4 pilar, threshold `BATAS_KUNING`/`BATAS_MERAH`, parameter eskalasi `N_HARI`/`M_HARI`), pemicu scan manual, pemantauan kesehatan layanan (*Background Scanner*, WhatsApp API, Email SMTP), serta rekam jejak *Audit Log* (*append-only*).

### 4.2 Fitur Utama
- **Multi-Factor Risk Scoring Engine**: Menghitung skor 0–100 dari 4 pilar berbobot dan menerapkan aturan *override* (misalnya sisa masa studi ≤ 1 semester langsung `MERAH`; presensi < 75% atau macet bimbingan > 30 hari minimal `KUNING`).
- **Pelacakan 6 Milestone TA & Log Bimbingan**: Memantau tahapan `Proposal → Sempro → Bimbingan → Semhas → Sidang → Yudisium` serta jumlah bimbingan terverifikasi (minimal 8 sesi).
- **Validasi Prasyarat Kelulusan & Action Plan**: Memeriksa bebas Nilai E, TOEFL ≥ 450, SSKM ≥ 100, Bebas Pustaka, dan status UKT (`LUNAS`/`MENUNGGAK` tanpa menampilkan nominal).
- **Notifikasi Failover & Eskalasi Berjenjang**: Notifikasi otomatis WA (Fonnte) → *failover* Email (SMTP Nodemailer) saat status berpindah ke `KUNING`/`MERAH`, serta evaluasi eskalasi otomatis (`N = 3` hari kerja, `M = 14` hari).
- **Pelaporan PDF & Audit Imutabel**: Ekspor laporan PDF (`pdfkit`) untuk Kaprodi dan Dosen Wali, serta proteksi *append-only* pada `counseling_log`, `bimbingan_log`, dan `audit_log`.

### 4.3 Manfaat yang Ditawarkan
- **Bagi Mahasiswa**: Menyadari potensi hambatan kelulusan lebih awal dan memiliki daftar langkah perbaikan (*Action Plan*) yang terarah.
- **Bagi Dosen Wali & Dosbing TA**: Pemantauan mahasiswa bimbingan terpusat, dokumentasi konseling/bimbingan rapi, serta laporan triwulan siap unduh dalam format PDF.
- **Bagi Kaprodi & Pimpinan**: Visibilitas tren KTW secara *real-time*, penanganan eskalasi terukur, serta tata kelola sistem yang transparan dan dapat diaudit.

---

## 5. Spesifikasi Teknis

### 5.1 Platform & Teknologi
| Lapisan | Teknologi Aktual | Keterangan |
| :--- | :--- | :--- |
| **Frontend (SPA)** | React 19 (JSX), Vite 8, Tailwind CSS v4, Recharts 3, Lucide React | Antarmuka web responsif untuk 5 peran dengan visualisasi grafik interaktif |
| **Backend (REST API)** | Node.js, Express.js 4, TypeScript 5.8, Zod, JWT (`jsonwebtoken`), `bcryptjs` | REST API `/api/v1/*` dengan autentikasi JWT (Access 15m, Refresh 7d) & *login lockout* |
| **Scheduler & Dokumen** | `node-cron`, `pdfkit`, custom structured logger | Pemindaian otomatis (02:00 WIB), evaluasi eskalasi (08:00 hari kerja), ekspor PDF |
| **Basis Data** | PostgreSQL 18 (`pg` pool) | 18 tabel relasional ternormalisasi + 3 *trigger append-only* + 7 indeks optimasi |
| **Notifikasi Eksternal** | **Fonnte API** (WhatsApp) + **Nodemailer SMTP** (Email Failover) | Pengiriman WA utama dengan *automatic failover* ke Email SMTP (teruji via Resend SMTP) |
| **Integrasi & Deployment** | REST API (`X-API-Key`), Webhook HMAC, Docker Compose & Nginx | 4 layanan kontainer: `db`, `migrate`, `backend`, `frontend` (Nginx reverse proxy) |

### 5.2 Arsitektur Sistem (4 Lapisan)
1. **Presentation Layer**: Aplikasi React SPA disajikan melalui Nginx, mengelola sesi JWT dan tampilan 5 dashboard peran.
2. **Application Layer**: Express.js REST API modular (`auth`, `students`, `doswal`, `dosbing`, `action-plans`, `escalations`, `analytics`, `configuration`, `scans`, `audit`, `notifications`, `risk`, `integration`) beserta *background cron jobs*.
3. **Data Layer**: PostgreSQL dengan 18 tabel terintegrasi dan proteksi *trigger* `prevent_ews_log_mutation()` untuk menjamin integritas *audit log*.
4. **Integration Layer**: Adapter Fonnte WhatsApp API, Adapter Nodemailer SMTP, serta antarmuka API Key & HMAC Webhook untuk ekosistem Smart University.

---

## 6. Kebutuhan Database, Hardware, dan Software

### 6.1 Kebutuhan Database (18 Tabel Aktual)
Basis data dirancang dalam **18 tabel** yang terbagi menjadi empat kelompok:
- **Master & Akses (6 tabel)**: `program_studi`, `roles`, `mahasiswa`, `dosen`, `users`, `user_roles`.
- **Akademik & Tugas Akhir (4 tabel)**: `relasi_bimbingan`, `tugas_akhir`, `ta_milestone`, `bimbingan_log`.
- **Pemindaian, Risiko & Tindak Lanjut (6 tabel)**: `scan_run`, `risk_score`, `notification_log`, `action_plan`, `counseling_log`, `escalations`.
- **Konfigurasi & Tata Kelola (2 tabel)**: `config_rule`, `audit_log`.

### 6.2 Kebutuhan Hardware & Software
- **Server Produksi (VPS / On-Premise)**: Minimal 4 vCPU, 8 GB RAM, 160 GB SSD, OS Linux (Ubuntu Server), Docker & Docker Compose, SSL/TLS HTTPS.
- **Perangkat Klien**: PC/Laptop atau perangkat seluler dengan peramban modern (Chrome, Edge, Firefox, Safari) dan koneksi internet/intranet kampus.
- **Software Pengembangan**: Node.js LTS, PostgreSQL 18 / Laragon, Git, VS Code, Postman.

---

## 7. Jadwal Pengerjaan & Tahapan SDLC (12 Minggu)

### 7.1 Breakdown Tahapan & Deliverables
| Fase | Durasi | Aktivitas Utama | Deliverables Utama |
| :--- | :---: | :--- | :--- |
| **1. Inisiasi & Analisis** | Minggu 1–2 | Pengumpulan kebutuhan, analisis *As-Is/To-Be*, perumusan 16 aturan bisnis (BRL) | Proposal Final, Dokumen BRD |
| **2. Perancangan Sistem** | Minggu 3–5 | Desain UI/UX 5 dashboard, pemodelan 18 tabel ERD, spesifikasi REST API | Dokumen SRS, SDD, Prototipe UI |
| **3. Konstruksi Core** | Minggu 6–9 | Implementasi Backend Express/TS, Risk Engine, Database PostgreSQL, Frontend 5 Peran | Source Code Backend & Frontend |
| **4. Integrasi & Notifikasi** | Minggu 9–10 | Integrasi WhatsApp Fonnte + Failover SMTP, Scheduler `node-cron`, API Smart University | Modul Notifikasi & Integrasi aktif |
| **5. Pengujian & UAT** | Minggu 10–11 | Pengujian fungsional (*black-box*), validasi BRL-01 s.d. BRL-16, pengujian ekspor PDF & RBAC | Laporan QA & Berita Acara UAT |
| **6. Deployment & Serah Terima** | Minggu 12 | Deployment Docker Compose, pelatihan pengguna, penyerahan dokumentasi akhir | Aplikasi Production & Dokumen Final |

### 7.2 Gantt Chart Ringkas (12 Minggu)
| Fase | M1 | M2 | M3 | M4 | M5 | M6 | M7 | M8 | M9 | M10 | M11 | M12 |
| :--- | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: |
| 1. Inisiasi & Analisis | █ | █ | | | | | | | | | | |
| 2. Perancangan (UI, DB, API) | | | █ | █ | █ | | | | | | | |
| 3. Konstruksi Core & Dashboard | | | | | | █ | █ | █ | █ | | | |
| 4. Integrasi & Notifikasi | | | | | | | | | █ | █ | | |
| 5. Pengujian QA & UAT | | | | | | | | | | █ | █ | |
| 6. Deployment & Serah Terima | | | | | | | | | | | | █ |

---

## 8. Tim Pengembang

| No | Nama Anggota | NIM | Peran Utama | Tanggung Jawab Inti |
| :---: | :--- | :---: | :--- | :--- |
| 1 | Farrel Endra Asrory | `24410100016` | Project Manager (PM) | Manajemen proyek, jadwal, risiko, dan koordinasi rilis |
| 2 | Michael Christopher | `24410100007` | Product Owner (PO) | Analisis bisnis, pengelolaan backlog, validasi kebutuhan pengguna |
| 3 | Novian Ardi Zulfikar | `24410100013` | UI/UX Designer | Desain antarmuka 5 dashboard peran & sistem desain |
| 4 | Michael Sanjaya | `25410105006` | Database Specialist | Perancangan 18 tabel PostgreSQL, trigger *append-only*, indeks & seed |
| 5 | Bagus Tilas Hidayatullah | `26410105001` | Backend Developer | REST API Express/TS, Risk Engine, Scheduler, Failover WA/SMTP, PDF |
| 6 | Dimitri Yusuf Prabowo | `24410100015` | Frontend Developer | Implementasi React SPA, integrasi API, visualisasi Recharts |
| 7 | Rafi Firdaus Fauzi | `24410100017` | Quality Assurance (QA) | Perencanaan uji, pengujian *black-box*, verifikasi BRL & UAT |

---

## 9. Estimasi Biaya

### 9.1 Biaya Jasa Pengembangan (SDM — 3 Bulan)
| Peran dalam Tim | Durasi | Biaya / Bulan | Total Biaya |
| :--- | :---: | :---: | :---: |
| Project Manager (PM) | 3 Bulan | Rp 2.000.000 | Rp 6.000.000 |
| Product Owner (PO) | 3 Bulan | Rp 1.500.000 | Rp 4.500.000 |
| UI/UX Designer | 3 Bulan | Rp 1.500.000 | Rp 4.500.000 |
| Database Specialist | 3 Bulan | Rp 1.500.000 | Rp 4.500.000 |
| Backend Developer | 3 Bulan | Rp 2.500.000 | Rp 7.500.000 |
| Frontend Developer | 3 Bulan | Rp 2.500.000 | Rp 7.500.000 |
| Quality Assurance (QA) | 3 Bulan | Rp 1.500.000 | Rp 4.500.000 |
| **Sub-Total Biaya SDM** | | | **Rp 39.000.000** |

### 9.2 Biaya Infrastruktur & Layanan Pendukung (Tahun Pertama)
| Komponen Pendukung | Spesifikasi / Keterangan | Total Biaya (1 Tahun) |
| :--- | :--- | :---: |
| Cloud Server (VPS) Production | 4 vCPU, 8 GB RAM, 160 GB SSD (Docker: Node.js, Nginx, PostgreSQL) | Rp 1.800.000 |
| Layanan WhatsApp Gateway & Email SMTP | Langganan WhatsApp API (Fonnte) & Email SMTP failover | Rp 1.200.000 |
| Domain & SSL Certificate | Domain/subdomain & sertifikat enkripsi HTTPS/TLS | Rp 500.000 |
| **Sub-Total Biaya Infrastruktur** | | **Rp 3.500.000** |

### 9.3 Rekapitulasi Total Anggaran
| Komponen Anggaran | Total |
| :--- | :---: |
| A. Biaya Jasa Pengembangan (SDM) | Rp 39.000.000 |
| B. Biaya Infrastruktur & Layanan Pendukung | Rp 3.500.000 |
| **Total Keseluruhan Proyek EWS** | **Rp 42.500.000** |

---

## 10. Skema Pembayaran

| Termin | Persentase | Nominal | Indikator Capaian (Milestone Deliverables) | Waktu |
| :---: | :---: | :---: | :--- | :---: |
| **Termin I (DP)** | 20% | Rp 8.500.000 | Persetujuan proposal, kontrak kerja, dan penyerahan dokumen BRD final. | Minggu 1–2 |
| **Termin II** | 30% | Rp 12.750.000 | Penyerahan dokumen SRS, SDD (ERD 18 tabel & arsitektur), dan desain UI/UX 5 peran. | Minggu 5 |
| **Termin III** | 30% | Rp 12.750.000 | Penyelesaian Backend REST API, Risk Engine, Frontend 5 Dashboard, serta integrasi WA/SMTP & Smart University. | Minggu 9–10 |
| **Termin IV (Final)** | 20% | Rp 8.500.000 | Penyelesaian pengujian QA & UAT, deployment Docker Production, serah terima *source code* & pelatihan pengguna. | Minggu 12 |
| **Total** | **100%** | **Rp 42.500.000** | | |
