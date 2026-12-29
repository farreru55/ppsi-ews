# LAPORAN PENGUJIAN (QA) — SIKLUS 2 (UJI ULANG & REGRESI)
## Early Warning System (EWS) Keterlambatan Kelulusan Mahasiswa

| Atribut Dokumen | Keterangan |
| :--- | :--- |
| **Aplikasi** | Early Warning System (EWS) Keterlambatan Kelulusan Mahasiswa |
| **Branch / Versi** | Branch `farrel` (Revisi Pasca-Perbaikan Bug QA Siklus 1) |
| **Dokumen Acuan** | BRD v2.0, Proposal v2.0, SRS v2.0, dan SDD v2.0 |
| **Tanggal Uji** | 17 Desember 2026 |
| **Hasil Akhir** | **LULUS — LAYAK RILIS** (18/18 Uji API & DB Lulus, 5/5 Peran UI Browser Lulus) |

---

## 1. Identitas & Lingkungan Pengujian

| Item | Keterangan |
| :--- | :--- |
| **Aplikasi** | Early Warning System (EWS) Keterlambatan Kelulusan Mahasiswa |
| **Repositori & Branch** | `github.com/farreru55/ppsi-ews` — branch `farrel` (pasca perbaikan bug QA) |
| **Acuan Pengujian** | Dokumen BRD, Proposal, SRS, & SDD Revisi 2.0 (Kelompok Izin Tampil) |
| **Tanggal Pengujian** | 17 Desember 2026 |
| **Sistem Operasi & Browser** | Windows 11 — Chromium / Google Chrome |
| **Backend & Frontend** | Node.js + Express 4 + TypeScript 5.8 (port `5000`); React 19 + Vite 8.3.8 (port `5173`) |
| **Basis Data** | PostgreSQL 18.2 (`ews_db`, 18 tabel, 3 trigger *append-only*, 7 indeks) |
| **Integrasi Notifikasi** | WhatsApp Gateway **Fonnte API** + Failover **Email SMTP (Nodemailer / Resend SMTP)** |

---

## 2. Ruang Lingkup & Metode Pengujian

Pengujian Siklus 2 mencakup **uji ulang (*re-test*)** seluruh temuan bug nyata dari Laporan QA Siklus 1 serta **uji regresi penuh (*full testing*)** pada dua lapisan:
1. **Pengujian Otomatis Backend, API, & Database (18 Skenario)**: Memverifikasi autentikasi & *lockout* (`T2`), audit login gagal (`S15`), RBAC (`TC38`), simpan & persistensi konfigurasi termasuk `BATAS_KUNING`, `BATAS_MERAH`, dan `JADWAL_SCAN` (`T1`, `S14`), *System Health* dinamis (`S16`), pemindaian manual (`TC36`), *Action Plan* (`TC11`), prioritas matriks & kelengkapan field Doswal (`S7`, `S8`, `S9`), validasi tanggal konseling (`S11`), validasi urutan milestone (`T11`), penolakan catatan eskalasi kosong (`T5`), filter antrean eskalasi (`S12`), ekspor PDF Doswal & Kaprodi (`TC19`, `TC32`), serta proteksi *trigger append-only* (`TC42` / BRL-16).
2. **Pengujian Black-Box UI di Browser Lintas 5 Peran**: Menguji alur login, tampilan dashboard, interaksi modal/drawer, notifikasi lonceng (`T3`), arah perubahan skor (`T4`), tanggal lokal WIB (`T10`, `S10`), *System Health*, dan logout pada seluruh 5 peran aktif (`MAHASISWA`, `DOSEN_WALI`, `DOSBING_TA`, `KAPRODI`, `SEKRETARIS_PIMPINAN`).

---

## 3. Ringkasan Hasil Pengujian

| Kategori Pengujian | Total Skenario | Lulus | Gagal | Persentase Kelulusan |
| :--- | :---: | :---: | :---: | :---: |
| Uji Otomatis Backend, REST API, & Trigger DB | 18 | 18 | 0 | **100%** |
| Uji Black-Box UI Browser (5 Peran Pengguna) | 5 | 5 | 0 | **100%** |
| **Total Keseluruhan** | **23** | **23** | **0** | **100%** |

---

## 4. Hasil Pengujian Backend, API, & Database (18 Skenario)

| ID Uji | Area / Modul | Skenario Pengujian | Hasil Aktual | Status |
| :---: | :--- | :--- | :--- | :---: |
| **API-01** | Sistem | Cek ketersediaan `GET /health` | HTTP `200`, status `UP` | **LULUS** |
| **TC03** | Autentikasi | Login 5 peran (`mahasiswa`, `doswal`, `dosbing`, `kaprodi.si`, `sekpim`) | Seluruh 5 peran HTTP `200` & menerbitkan JWT | **LULUS** |
| **T2 / TC40** | Keamanan | 5x gagal login pada `mahasiswa`, lalu coba login dengan NIM `24410100007` | HTTP `429` (`ACCOUNT_LOCKED`, terkunci 15 menit berbasis `user_id`) | **LULUS** |
| **S15** | Audit Log | Percobaan login gagal dan penguncian akun tercatat di `audit_log` | Baris `Login gagal` / `dikunci` tercatat di `audit_log` | **LULUS** |
| **TC38** | RBAC | Akun `MAHASISWA` mengakses `GET /api/v1/audit-logs` | Ditolak HTTP `403 Forbidden` | **LULUS** |
| **T1 / S14** | Konfigurasi | `PUT /api/v1/config` menyimpan bobot 4 pilar, `BATAS_KUNING=45`, `BATAS_MERAH=75`, `JADWAL_SCAN=3`, `N_HARI=3`, `M_HARI=14` | Seluruh 9 parameter tersimpan & persisten pada `GET /config` | **LULUS** |
| **S16** | System Health | `GET /api/v1/audit-logs/health` membaca status dinamis dari DB & env | `Scanner=Online`, `WA=Siap`, `Email=Sehat` (3/3 terkirim) | **LULUS** |
| **TC36** | Pemindaian | Pemicu pemindaian manual `POST /api/v1/scans` | HTTP `200`, 6 mahasiswa aktif dipindai | **LULUS** |
| **TC05** | Mahasiswa | `GET /api/v1/students/me/risk` mengembalikan skor, status, & delta | Skor `24`, Status `KUNING`, Delta akurat | **LULUS** |
| **TC11** | Action Plan | `PATCH /api/v1/action-plans/:id` ubah status selesai & persisten | HTTP `200`, tersimpan permanen di DB | **LULUS** |
| **S7 / S8 / S9** | Dosen Wali | `GET /api/v1/students/advisees` terurut prioritas & lengkap atribut | Terurut `MERAH→KUNING→HIJAU`; field `ipk`, `toefl`, `sskm`, `memblokirPendaftaran` lengkap | **LULUS** |
| **S11** | Konseling | `POST /students/:nim/counseling` dengan `target < tglKonseling` | Ditolak validasi Zod HTTP `422` | **LULUS** |
| **TC19** | PDF Doswal | `GET /api/v1/doswal/laporan-konseling/pdf?tahun=2026&triwulan=4` | HTTP `200`, `application/pdf` (3.059 bytes) | **LULUS** |
| **T11 / TC26** | Dosbing TA | `POST /api/v1/dosbing/bimbingan` melompati milestone (`Sempro` → `Yudisium`) | Ditolak HTTP `400` (*"Milestone tidak boleh melompati tahap"*) | **LULUS** |
| **S12** | Eskalasi | `GET /api/v1/escalations` tidak menampilkan mahasiswa `HIJAU` di antrean aktif | `NoHijauPending=true` (hanya `MERAH`/`KUNING`) | **LULUS** |
| **T5 / TC31** | Eskalasi | `PATCH /api/v1/escalations/:id` dengan catatan keputusan kosong (`"   "`) | Ditolak HTTP `400` (*"Catatan keputusan tindak lanjut wajib diisi"*) | **LULUS** |
| **TC32** | PDF Kaprodi | `GET /api/v1/reports/export?format=pdf` | HTTP `200`, `application/pdf` (2.569 bytes) | **LULUS** |
| **TC42 / BRL-16** | Database | Eksekusi `DELETE FROM audit_log` secara langsung | Ditolak trigger PostgreSQL `prevent_ews_log_mutation()` | **LULUS** |

---

## 5. Hasil Pengujian UI Browser (5 Peran) & Status Penutupan Bug Siklus 1

### 5.1 Ringkasan Uji UI per Peran
1. **Mahasiswa (`mahasiswa` / `password123`) — LULUS**:
   - Dashboard memuat skor `24 dari 100`, badge `Risiko Kuning • Waspada`, label perubahan skor `Stabil (0 poin)` (memperbaiki bug **T4**), teks pemicu dinamis *"Pemicu utama: Bimbingan macet 308 hari"* (memperbaiki **R3**), 4 pilar risiko, 6 tahap milestone TA, checklist *Action Plan*, dan 5 prasyarat kelulusan.
   - Klik ikon lonceng notifikasi menampilkan toast aktual *"Peringatan Status KUNING (Skor 24): Bimbingan macet 308 hari"* (memperbaiki **T3**).
2. **Dosen Wali (`doswal` / `password123`) — LULUS**:
   - Matriks menampilkan 6 mahasiswa terurut berdasarkan prioritas status (`Kuning` 52, 27, 24, 18 → `Hijau` 0, 0) (memperbaiki **S7**).
   - *Drawer* **Detail Trigger** menampilkan kartu **IPK, TOEFL & Poin SSKM** (`IPK 2.85 • TOEFL 468 • SSKM 75/100`) serta status UKT akurat (`Menunggak — Memblokir pendaftaran ujian/sidang (BRL-08)`) (memperbaiki **S8, S9**).
   - Modal **Catat Konseling Akademik** otomatis terisi tanggal lokal WIB hari ini (`2026-12-17`) dan target +14 hari (`2026-12-31`) (memperbaiki **T10, S10**).
3. **Dosen Pembimbing TA (`dosbing` / `password123`) — LULUS**:
   - Daftar mahasiswa bimbingan TA menampilkan 3 mahasiswa bimbingan aktif beserta judul TA, tahap milestone, progres sesi, dan selisih hari tanpa bimbingan dinamis (memperbaiki **T6, S3**).
   - Modal **Input Bimbingan TA** otomatis terisi tanggal lokal WIB hari ini (`2026-12-17`).
4. **Kaprodi (`kaprodi.si` / `password123`) — LULUS**:
   - Menampilkan KPI Kesehatan KTW (`33,3%`), grafik Sebaran Status (`Hijau 33%`, `Kuning 67%`, `Merah 0%`), grafik *TA Bottleneck Analytics*, dan *Escalation Queue* tanpa mahasiswa Hijau yang belum ditindaklanjuti (memperbaiki **S12**).
5. **Sekretaris Pimpinan (`sekpim` / `password123`) — LULUS**:
   - Menampilkan konfigurasi Bobot 4 Pilar (`Total bobot 100%`), Threshold Kuning (`40`) & Merah (`70`), dropdown `Jadwal scan otomatis` yang persisten (memperbaiki **T1, S14**), 3 kartu **System Health Dinamis** (`Background Scanner: Online`, `WhatsApp API: Siap`, `Email API SMTP: Sehat • 100% terkirim 3/3`) (memperbaiki **S16**), serta tabel *Audit Log* *append-only* dengan pagination 10 baris/halaman.

### 5.2 Status Penyelesaian Bug Kritis (Siklus 1 → Siklus 2)
| ID Bug Siklus 1 | Ringkasan Temuan | Status Siklus 2 |
| :---: | :--- | :---: |
| **T1 & S14** | Konfigurasi & jadwal scan tidak tersimpan | **FIXED & VERIFIED** |
| **T2 & S15** | Lockout login bisa ditembus via NIM & login gagal tidak tercatat di audit | **FIXED & VERIFIED** |
| **T3** | Ikon lonceng notifikasi statis/palsu | **FIXED & VERIFIED** |
| **T4** | Arah perubahan skor selalu bertuliskan "Turun (Membaik)" | **FIXED & VERIFIED** |
| **T5 & S12** | Catatan eskalasi kosong diisi teks karangan & mahasiswa Hijau di antrean | **FIXED & VERIFIED** |
| **T6, S3, S6** | `hari_tanpa_bimbingan` selalu di-reset ke 0 & skor tidak dihitung ulang | **FIXED & VERIFIED** |
| **T7** | Mahasiswa belum dipindai tampil "Hijau • Aman" skor 0 | **FIXED & VERIFIED** |
| **T9 & S1** | Sisa studi 2 sem & UKT memblokir tidak sesuai klasifikasi `KUNING` | **FIXED & VERIFIED** |
| **T10 & S10** | Tanggal konseling reset ke `28/05/2026` & bug mundur 1 hari (UTC) | **FIXED & VERIFIED** |
| **T11** | Milestone TA bisa melompat atau mundur | **FIXED & VERIFIED** |
| **S7, S8, S9** | Urutan matriks Doswal & detail trigger kurang IPK/TOEFL/SSKM/UKT | **FIXED & VERIFIED** |
| **S11 & S16 & S17** | Validasi tanggal konseling, kartu Health hardcode, & seeder DB baru | **FIXED & VERIFIED** |
| **T8, S2, S5, R1, R2, R5** | Perbedaan aturan dokumen lama (Revisi 1) vs dokumen baru (Revisi 2.0) | **DISINKRONKAN (Revisi 2.0)** |

---

## 6. Lampiran Bukti Pengujian

Bukti tangkapan layar berikut diambil dari pengujian langsung pada `http://localhost:5173` (17 Desember 2026) yang menampilkan panel Sekretaris Pimpinan dengan konfigurasi parameter EWS, 3 kartu **System Health Dinamis** (`Background Scanner: Online`, `WhatsApp API: Siap`, `Email API SMTP: Sehat • 100% terkirim 3/3`), serta tabel **Audit Log (*append-only*)**:

![Gambar 1. Bukti Pengujian UI — Dashboard Sekretaris Pimpinan (System Health Dinamis & Audit Log Append-Only)](final_step_22.png)

---

## 7. Kesimpulan & Catatan Minor

**Kesimpulan: LAYAK RILIS (LULUS UJI REGRESI SIKLUS 2).**
Seluruh 18 skenario pengujian otomatis Backend/API/Database dan seluruh 5 peran antarmuka web lulus **100%** tanpa error fungsional maupun console error, serta 100% selaras dengan dokumen **BRD, Proposal, SRS, dan SDD Revisi 2.0**.

**Catatan Minor (Non-Blokir, Opsional untuk Penyempurnaan Lanjutan):**
1. Pada viewport sempit (~1015 px), tombol pada kolom kanan `AKSI` di tabel Dosbing sedikit terpotong secara horizontal dan memerlukan *horizontal scroll* ringan.
2. Elemen `<label>` pada modal konseling dapat ditambahkan atribut `htmlFor`/`id` untuk meningkatkan aksesibilitas.
3. Pengujian pengiriman langsung WhatsApp via Fonnte menunggu aktivasi nomor SIM baru; jalur *failover* Email SMTP (Resend SMTP) telah terverifikasi aktif (`100% terkirim 3/3`).
