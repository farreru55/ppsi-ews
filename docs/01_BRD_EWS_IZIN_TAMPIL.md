# BUSINESS REQUIREMENTS DOCUMENT (BRD)
## Early Warning System (EWS) Keterlambatan Kelulusan Mahasiswa

| Atribut Dokumen | Keterangan |
| :--- | :--- |
| **Nama Sistem** | Early Warning System (EWS) Keterlambatan Kelulusan Mahasiswa |
| **Institusi** | Program Studi S1 Sistem Informasi, Fakultas Teknologi dan Informatika, Universitas Dinamika |
| **Tim Pengembang** | Kelompok Izin Tampil (Kelas P1 — Proyek Pengembangan Sistem Informasi) |
| **Versi / Tahun** | Revisi 2.0 (Selaras Implementasi Sistem) — 2026 |

**Anggota Tim:**
1. Farrel Endra Asrory (`24410100016`) — Project Manager
2. Michael Christopher (`24410100007`) — Product Owner
3. Novian Ardi Zulfikar (`24410100013`) — UI/UX Designer
4. Michael Sanjaya (`25410105006`) — Database Specialist
5. Bagus Tilas Hidayatullah (`26410105001`) — Backend Developer
6. Dimitri Yusuf Prabowo (`24410100015`) — Frontend Developer
7. Rafi Firdaus Fauzi (`24410100017`) — Quality Assurance

---

## 1. Business Background & Problem Statement

### 1.1 Business Background
Kelulusan Tepat Waktu (KTW) merupakan salah satu indikator kinerja utama (IKU) perguruan tinggi dalam penilaian akreditasi dan mutu akademik. Di Universitas Dinamika, data yang memengaruhi kelulusan mahasiswa—seperti progres Tugas Akhir (TA), nilai dan presensi perkuliahan, poin Satuan Kredit Kegiatan Mahasiswa (SSKM), skor TOEFL, status Bebas Pustaka, serta status pembayaran UKT—tersebar di berbagai unit dan sistem terpisah. Tanpa mekanisme deteksi terpadu, potensi keterlambatan kelulusan (Lulus Tidak Tepat Waktu / LTTW) baru teridentifikasi saat mahasiswa sudah berada di semester akhir.

Sebagai bagian dari ekosistem **Smart University**, dibutuhkan **Early Warning System (EWS) Keterlambatan Kelulusan Mahasiswa** yang memindai risiko secara berkala, mengklasifikasikan status risiko, menyampaikan peringatan dini multi-kanal (WhatsApp dengan failover Email), serta menyediakan dashboard pemantauan dan tindak lanjut berbasis peran.

### 1.2 Problem Statement
1. **Deteksi Risiko Terlambat**: Belum ada sistem penilaian risiko terpusat yang menggabungkan faktor TA, Akademik, SSKM, dan Keuangan secara otomatis.
2. **Stagnasi Bimbingan TA Tidak Terpantau**: Mahasiswa yang berhenti bimbingan lebih dari 30 hari atau belum memenuhi minimal 8 kali bimbingan baru diketahui menjelang batas masa studi.
3. **Hambatan Prasyarat Yudisium Menumpuk di Akhir**: Nilai E, skor TOEFL < 450, poin SSKM < 100, status Bebas Pustaka, dan tunggakan UKT sering baru disadari saat pendaftaran sidang/yudisium.
4. **Tindak Lanjut & Eskalasi Tidak Terukur**: Belum ada log konseling akademik/TA yang terdokumentasi permanen serta mekanisme eskalasi berjenjang dari Mahasiswa ke Dosen Wali/Dosbing TA hingga Kaprodi.

---

## 2. Business Objectives

1. **Mendeteksi Risiko LTTW Lebih Dini**: Mengidentifikasi mahasiswa berisiko melalui skor komposit 4 pilar (Progres TA, Akademik, SSKM, Keuangan) secara otomatis dan terjadwal.
2. **Meningkatkan Kecepatan Intervensi**: Mempercepat tindak lanjut melalui notifikasi otomatis (WhatsApp dengan failover Email SMTP), checklist *Action Plan*, serta pencatatan konseling akademik dan bimbingan TA.
3. **Mendukung Keputusan Pimpinan Prodi**: Menyediakan analitik tingkat KTW, distribusi status risiko, *bottleneck* tahapan TA, antrean eskalasi, dan ekspor laporan PDF bagi Kaprodi serta laporan konseling triwulan bagi Dosen Wali.
4. **Menjamin Tata Kelola & Integrasi Smart University**: Menyediakan konfigurasi parameter risiko yang fleksibel, pemantauan kesehatan layanan sistem, *audit log* permanen (*append-only*), serta antarmuka API/Webhook bagi modul Smart University lain.

---

## 3. Stakeholder & Requirements

Sistem EWS melayani **5 peran pengguna aktif** di dalam aplikasi ditambah unit pendukung eksternal:

| Stakeholder | Peran di Sistem (RBAC) | Kebutuhan Utama terhadap Sistem |
| :--- | :--- | :--- |
| **Mahasiswa** | `MAHASISWA` | Melihat status & skor risiko pribadi, progres 6 milestone TA, validasi prasyarat kelulusan yudisium, checklist *Action Plan* interaktif, serta menerima notifikasi peringatan dini. |
| **Dosen Wali (DPA)** | `DOSEN_WALI` | Memantau daftar mahasiswa perwalian berisiko, melihat detail risiko & milestone, mencatat konseling akademik (*append-only*), serta melihat dan mengunduh Laporan Konseling Triwulan (PDF). |
| **Dosen Pembimbing TA** | `DOSBING_TA` | Memantau daftar mahasiswa bimbingan TA, mencatat sesi bimbingan TA beserta pembaruan tahap milestone, serta mencatat log konseling khusus TA. |
| **Ketua Program Studi (Kaprodi)** | `KAPRODI` | Memantau dashboard eksekutif KTW & tren risiko prodi, mengidentifikasi *bottleneck* milestone TA, menindaklanjuti antrean eskalasi mahasiswa kritis, dan mengekspor laporan PDF prodi. |
| **Sekretaris Pimpinan** | `SEKRETARIS_PIMPINAN` | Mengatur bobot 4 pilar risiko, threshold klasifikasi, parameter eskalasi (`N`/`M` hari), memicu pemindaian manual, memantau kesehatan layanan (*Scanner*, WhatsApp API, Email SMTP), serta memeriksa *Audit Log* (*append-only*). |
| **Unit Eksternal (BAAK, Keuangan, Kemahasiswaan, Perpustakaan)** | Integrasi / Sumber Data | Menyediakan data akademik, status UKT (tanpa nominal), poin SSKM, dan status bebas pustaka sebagai input penilaian risiko. |

---

## 4. As-Is Business Process

### 4.1 Alur Proses Saat Ini (As-Is)
```mermaid
flowchart LR
    A[Mahasiswa menjalani perkuliahan & TA] --> B[Data tersebar di Akademik, Keuangan, SSKM, Perpustakaan]
    B --> C[Pemantauan manual oleh Doswal / Dosbing saat KRS atau akhir semester]
    C --> D{Masalah terdeteksi?}
    D -- Tidak / Terlambat --> E[Hambatan menumpuk saat pendaftaran Sidang / Yudisium]
    D -- Ya --> F[Teguran lisan / chat tidak terdokumentasi]
    E --> G[Keterlambatan Kelulusan / LTTW]
```

### 4.2 Pain Points Proses As-Is
- **Data Terfragmentasi**: Dosen Wali dan Kaprodi harus memeriksa beberapa sumber berbeda untuk mengetahui kondisi menyeluruh satu mahasiswa.
- **Reaktif, Bukan Proaktif**: Peringatan baru muncul saat mahasiswa gagal mendaftar sidang atau melewati batas semester.
- **Minim Rekam Jejak**: Catatan konseling dan bimbingan tersebar di dokumen pribadi/chat sehingga sulit diaudit atau dilaporkan per triwulan.

---

## 5. Problem / GAP Analysis

| No | Aspek Pemantauan | Kondisi Saat Ini (As-Is) | Kondisi Target (To-Be) | GAP / Solusi EWS |
| :---: | :--- | :--- | :--- | :--- |
| 1 | Deteksi Risiko | Manual & insidental di akhir semester | Pemindaian otomatis terjadwal & manual berbasis skor 4 pilar | Implementasi *Multi-Factor Risk Scoring Engine* |
| 2 | Pemantauan TA | Catatan bimbingan tidak terhubung ke peringatan dini | Pelacakan 6 milestone TA + pencatatan sesi bimbingan oleh Dosbing TA | Modul *TA Milestone* & `bimbingan_log` |
| 3 | Prasyarat Yudisium | Dicek manual saat pendaftaran yudisium | Validasi otomatis (Nilai E, TOEFL, SSKM, Bebas Pustaka, UKT) | Panel Prasyarat Kelulusan & *Action Plan* |
| 4 | Notifikasi & Eskalasi | Chat pribadi tanpa SLA eskalasi | Notifikasi otomatis WA (failover Email) + eskalasi berjenjang (`N=3`, `M=14` hari) | *Notification Failover Service* & *Escalation Engine* |
| 5 | Pelaporan & Tata Kelola | Rekap manual di spreadsheet | Dashboard 5 peran, ekspor PDF (Doswal & Kaprodi), konfigurasi aturan & *Audit Log* | Dashboard RBAC, PDF Generator, & *Append-Only Audit* |

---

## 6. To-Be Business Process

```mermaid
flowchart TD
    S[Scheduler / Scan Manual EWS] --> R[Hitung Skor 4 Pilar: TA 40%, Akademik 30%, SSKM 15%, Keuangan 15%]
    R --> C{Klasifikasi Status Risiko}
    C -- HIJAU --> H[Tampil Aman di Dashboard]
    C -- KUNING / MERAH --> N[Kirim Notifikasi WA via Fonnte; jika gagal -> Failover Email SMTP]
    N --> M[Mahasiswa melihat Dashboard & menyelesaikan Action Plan]
    M --> D[Doswal catat Konseling Akademik / Dosbing catat Bimbingan & Konseling TA]
    D --> E{Membaik dalam N=3 / M=14 hari?}
    E -- Ya --> H
    E -- Tidak --> K[Eskalasi otomatis ke Antrean Kaprodi untuk tindak lanjut]
    K --> P[Kaprodi & Doswal ekspor Laporan PDF; Sekretaris Pimpinan pantau Health & Audit Log]
```

---

## 7. Business & Functional Requirements

### 7.1 Business Requirements (BR)
| ID | Deskripsi Kebutuhan Bisnis |
| :---: | :--- |
| **BR1** | Sistem mendeteksi mahasiswa berisiko LTTW secara dini berdasarkan 4 pilar: Progres TA, Akademik, Non-Akademik (SSKM), dan Administrasi Keuangan. |
| **BR2** | Sistem menyampaikan peringatan risiko dan rekomendasi tindak lanjut secara otomatis kepada mahasiswa serta menyediakan sarana pemantauan dan pencatatan bagi Dosen Wali dan Dosen Pembimbing TA. |
| **BR3** | Sistem mendukung pengambilan keputusan Kaprodi melalui dashboard analitik KTW, *bottleneck* TA, antrean eskalasi, dan laporan PDF, serta tata kelola aturan oleh Sekretaris Pimpinan. |
| **BR4** | Sistem menyediakan antarmuka integrasi (REST API & Webhook) bagi ekosistem Smart University (University Dashboard, AI Academic Advisor, Smart Scheduling). |

### 7.2 Functional Requirements (FR)
| ID | Deskripsi Kebutuhan Fungsional |
| :---: | :--- |
| **FR1** | Menjalankan pemindaian risiko otomatis terjadwal (harian/berkala) maupun pemindaian manual oleh Sekretaris Pimpinan. |
| **FR2** | Mengklasifikasikan status risiko mahasiswa (`HIJAU`, `KUNING`, `MERAH`) berdasarkan skor berbobot dan aturan *override* bisnis. |
| **FR3** | Melacak 6 tahap milestone TA (`Proposal`, `Sempro`, `Bimbingan`, `Semhas`, `Sidang`, `Yudisium`), progres bimbingan terverifikasi (minimal 8 sesi), serta pencatatan log bimbingan oleh Dosen Pembimbing TA. |
| **FR4** | Mengirimkan notifikasi peringatan saat status risiko berubah ke `KUNING`/`MERAH` melalui WhatsApp (Fonnte API) dengan mekanisme *automatic failover* ke Email SMTP (Nodemailer), serta mencatat seluruh log pengiriman. |
| **FR5** | Mengevaluasi dan membuat eskalasi otomatis berjenjang (`N = 3` hari kerja, `M = 14` hari) ke antrean tindak lanjut Kaprodi apabila risiko tidak membaik. |
| **FR6** | Menyediakan dashboard personal Mahasiswa berisi skor/status risiko, rincian 4 pilar, progres milestone TA, validasi prasyarat kelulusan, dan checklist *Action Plan* interaktif. |
| **FR7** | Menyediakan dashboard terpisah untuk Dosen Wali (daftar perwalian, konseling akademik, Laporan Konseling Triwulan & ekspor PDF) dan Dosen Pembimbing TA (daftar bimbingan TA, catat sesi bimbingan & update milestone, konseling TA). |
| **FR8** | Menyediakan dashboard eksekutif Kaprodi (statistik KTW, distribusi risiko, tren, *bottleneck* TA, tindak lanjut eskalasi, dan ekspor laporan PDF). |
| **FR9** | Menyediakan panel Sekretaris Pimpinan untuk mengelola konfigurasi bobot/threshold/eskalasi, memicu pemindaian manual, memantau kesehatan layanan (*Scanner*, WhatsApp API, Email SMTP), dan meninjau *Audit Log* (*append-only*). |
| **FR10** | Menyediakan endpoint integrasi Smart University (analitik agregat & daftar mahasiswa berisiko dilindungi API Key, serta webhook inbound AI Academic Advisor dengan verifikasi HMAC). |
| **FR11** | Memantau presensi perkuliahan terendah mahasiswa (`< 75%`) sebagai pemicu peringatan risiko akademik. |
| **FR12** | Memvalidasi kelengkapan prasyarat kelulusan Yudisium: bebas Nilai E (`jml_nilai_e = 0`), skor TOEFL (`>= 450`), poin SSKM (`>= 100`), status Bebas Pustaka, dan status UKT (`LUNAS`). |

---

## 8. Data & Information Requirements

| Pilar / Kategori | Atribut Data Utama | Keterangan & Sumber |
| :--- | :--- | :--- |
| **Progres TA** | Judul TA, tahap 6 milestone, `bimbingan_terverifikasi` (target minimal 8), `hari_tanpa_bimbingan`, `jml_perpanjangan` | Diperbarui dari pencatatan bimbingan TA & data TA prodi |
| **Akademik** | IPK, SKS lulus, `semester`, `sisa_masa_studi`, `presensi_terendah`, `jml_nilai_e`, `skor_toefl`, `bebas_pustaka` | Data akademik & perpustakaan |
| **Non-Akademik (SSKM)** | `poin_sskm` (standar kelulusan minimal 100 poin) | Data kemahasiswaan |
| **Keuangan** | `status_ukt` (`LUNAS` / `MENUNGGAK`), `memblokir_pendaftaran` (boolean) | Tanpa menyimpan/menampilkan nominal rupiah (privasi BRL-14) |
| **Log & Tata Kelola** | `scan_run`, `risk_score`, `notification_log`, `action_plan`, `counseling_log`, `bimbingan_log`, `escalations`, `config_rule`, `audit_log` | Disimpan di PostgreSQL; log konseling, bimbingan, dan audit bersifat *append-only* |

---

## 9. Business Rules (BRL)

| ID | Kategori | Aturan Bisnis |
| :---: | :--- | :--- |
| **BRL-01** | Jadwal Pemindaian | Pemindaian risiko berjalan otomatis secara berkala melalui scheduler (`node-cron`) dan dapat dipicu secara manual oleh Sekretaris Pimpinan. |
| **BRL-02** | Perhitungan Skor | Skor risiko total (0–100) merupakan rata-rata berbobot 4 pilar yang dapat dikonfigurasi. Nilai default: **Progres TA 40%**, **Akademik 30%**, **SSKM 15%**, **Keuangan 15%** (total bobot wajib 100%). |
| **BRL-03** | Klasifikasi Status | Default ambang batas: **HIJAU** (`0–39`), **KUNING** (`40–69`), **MERAH** (`70–100`), dapat disesuaikan melalui `config_rule` (`BATAS_KUNING`, `BATAS_MERAH`). |
| **BRL-04** | Override Red Alert | Mahasiswa langsung berstatus **MERAH** apabila `skor_total >= BATAS_MERAH` atau `sisa_masa_studi <= 1` semester untuk mencegah *Drop Out* (DO). |
| **BRL-05** | Pemicu Faktor TA | Menambah skor risiko TA apabila `hari_tanpa_bimbingan > 14` (dan memicu minimal `KUNING` jika `> 30` hari), `jml_perpanjangan >= 1`, atau `bimbingan_terverifikasi < 4` (target minimal 8 sesi). |
| **BRL-06** | Pemicu Faktor Akademik | Menambah skor risiko akademik apabila `presensi_terendah < 75%` (memicu minimal `KUNING`), `jml_nilai_e > 0`, `IPK < 2.75`, atau `skor_toefl < 450`. |
| **BRL-07** | Pemicu Faktor SSKM | Menambah skor risiko SSKM secara proporsional apabila `poin_sskm < 100`. |
| **BRL-08** | Pemicu Faktor Keuangan | Menambah skor risiko keuangan apabila `status_ukt = 'MENUNGGAK'`; jika `memblokir_pendaftaran = TRUE`, mahasiswa minimal berstatus `KUNING`. |
| **BRL-09** | Batas Masa Studi | Mahasiswa dengan `sisa_masa_studi <= 2` semester minimal berstatus `KUNING`, dan `<= 1` semester langsung berstatus `MERAH`. |
| **BRL-10** | Notifikasi Failover | Saat pemindaian mendeteksi perubahan status menjadi `KUNING` atau `MERAH`, sistem mengirim notifikasi via **WhatsApp (Fonnte API)**; bila gagal, sistem otomatis melakukan **failover ke Email SMTP (Nodemailer)** dan mencatatnya di `notification_log`. |
| **BRL-11** | Eskalasi Berjenjang | Evaluasi eskalasi berjalan tiap hari kerja menggunakan parameter `N_HARI` (default 3 hari) untuk tindak lanjut Dosen Wali dan `M_HARI` (default 14 hari) untuk eskalasi ke antrean Kaprodi. |
| **BRL-12** | Definisi Membaik | Risiko dianggap membaik jika level status turun atau `skor_total` menurun dibandingkan hasil pemindaian sebelumnya (`perubahan_skor < 0`). |
| **BRL-13** | Hak Akses (RBAC & Scoping) | Mahasiswa hanya mengakses data pribadinya; Dosen Wali hanya mengakses mahasiswa perwaliannya; Dosbing TA hanya mengakses mahasiswa bimbingan TA-nya; Kaprodi mengakses data prodinya; Sekretaris Pimpinan mengelola konfigurasi, health, dan audit. |
| **BRL-14** | Privasi Keuangan | Sistem hanya menyimpan dan menampilkan status kelayakan pembayaran (`LUNAS`/`MENUNGGAK`) tanpa rincian nominal tagihan. |
| **BRL-15** | Peran Pendukung Keputusan | EWS bersifat *decision support*; sistem tidak mengubah nilai akademik, status kemahasiswaan, atau memblokir layanan kampus secara otomatis. |
| **BRL-16** | Audit & Imutabilitas | Tabel `counseling_log`, `bimbingan_log`, dan `audit_log` dilindungi *trigger* database *append-only* sehingga tidak dapat diubah (`UPDATE`) maupun dihapus (`DELETE`). |

---

## 10. Scope & Out of Scope

### 10.1 In Scope
- Autentikasi JWT dengan proteksi *login lockout* dan otorisasi RBAC untuk 5 peran (`MAHASISWA`, `DOSEN_WALI`, `DOSBING_TA`, `KAPRODI`, `SEKRETARIS_PIMPINAN`).
- *Risk Scoring Engine* 4 pilar, pemindaian terjadwal & manual, serta konfigurasi parameter dinamis.
- Pelacakan 6 milestone TA, pencatatan bimbingan TA, konseling akademik/TA, *Action Plan* mahasiswa, serta validasi prasyarat yudisium.
- Notifikasi WhatsApp (Fonnte API) dengan *automatic failover* ke Email SMTP (Nodemailer) dan eskalasi berjenjang.
- Ekspor laporan PDF (Kaprodi & Laporan Konseling Triwulan Dosen Wali), pemantauan kesehatan layanan, dan *Audit Log* *append-only*.
- Endpoint REST API & Webhook untuk integrasi ekosistem Smart University.

### 10.2 Out of Scope
- Pemrosesan transaksi pembayaran UKT, pengelolaan nilai/KRS langsung, atau pencetakan ijazah/transkrip resmi.
- Aplikasi mobile native (Android/iOS); akses dilakukan melalui antarmuka web responsif.
- Pengubahan status akademik atau pemblokiran layanan kampus secara otomatis tanpa keputusan pimpinan/dosen.

---

## 11. Expected Benefits & KPI

| Kategori | Indikator Kinerja Utama (KPI) | Target |
| :--- | :--- | :--- |
| **Akademik** | Penurunan persentase mahasiswa LTTW pada prodi pengguna | Turun ≥ 15% dalam 2 semester |
| **Responsivitas** | Waktu identifikasi risiko keterlambatan sejak indikator muncul | ≤ 24 jam (pemindaian otomatis harian) |
| **Keandalan Notifikasi** | Tingkat keberhasilan pengiriman notifikasi (WA + Failover Email) | ≥ 95% terkirim & tercatat di `notification_log` |
| **Kepatuhan Bimbingan** | Dokumentasi sesi konseling akademik & bimbingan TA tercatat digital | 100% mahasiswa status `MERAH` memiliki log tindak lanjut |
| **Tata Kelola** | Integritas log audit & konseling tanpa manipulasi data | 100% *append-only* di tingkat database |

---

## 12. Integration with Smart University

EWS berperan sebagai penyedia intelijen risiko kelulusan di dalam ekosistem Smart University melalui mekanisme berikut:
1. **University Dashboard**: Mengonsumsi data agregat risiko kelulusan prodi melalui `GET /api/v1/integration/analytics/aggregate` (autentikasi `X-API-Key`).
2. **Smart Scheduling**: Mengonsumsi daftar mahasiswa berisiko pada mata kuliah terkait melalui `GET /api/v1/integration/students/at-risk-courses` (autentikasi `X-API-Key`).
3. **AI Academic Advisor**: Mengirimkan rekomendasi atau pembaruan tindak lanjut ke EWS melalui webhook inbound `POST /api/v1/integration/webhooks/ai-advisor` (verifikasi *HMAC signature*).
