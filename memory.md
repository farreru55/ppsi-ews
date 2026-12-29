# Project Memory

## Tujuan

EWS membantu Universitas Dinamika mendeteksi risiko keterlambatan kelulusan, memantau progres Tugas Akhir, menerbitkan Kartu Bimbingan Tugas Akhir, dan mengoordinasikan tindak lanjut antara mahasiswa, dosen, Kaprodi, dan Sekretaris Pimpinan.

## Peran

- `MAHASISWA`
- `DOSEN_WALI`
- `DOSBING_TA`
- `KAPRODI`
- `SEKRETARIS_PIMPINAN`

Otorisasi dan cakupan data wajib tetap mengikuti peran serta relasi aktif. Dosen Wali menggunakan relasi `jenis = 'DOSEN_WALI'`; Dosen Pembimbing TA menggunakan `jenis = 'DOSBING_TA'`.

## Keputusan dan kondisi penting

- Skema basis data terdiri dari **18 tabel** di `src/database/schema.sql`, dengan 3 *trigger append-only* (`prevent_ews_log_mutation()`) pada `counseling_log`, `bimbingan_log`, dan `audit_log`.
- **Konvensi NIM & Angkatan**: 2 digit awal NIM mahasiswa adalah tahun angkatan (`2000 + LEFT(nim, 2)`), misalnya `24410100007` = Angkatan `2024`, `20410100008` = Angkatan `2020`, `26410105001` = Angkatan `2026`. Seeder menurunkan `angkatan` secara otomatis dari 2 digit awal NIM agar selalu konsisten.
- **Seeder komprehensif 1 tahun (`src/database/seed.ts`)** berjalan idempoten (aman terhadap trigger *append-only* pada `bimbingan_log`, `counseling_log`, dan `audit_log`):
  - Menyediakan **1 Kaprodi** (`kaprodi.si`), **1 Sekretaris Pimpinan** (`sekpim`), **5 Dosen Wali** (`doswal`, `doswal.diana`, `doswal.arif`, `doswal.sinta`, `doswal.budi`), **5 Dosen Pembimbing TA** (`dosbing`..`dosbing5`), dan **46 Mahasiswa** (43 aktif dipindai lintas HIJAU/KUNING/MERAH & angkatan 2019–2026, 1 aktif `BELUM_DIPINDAI` [`mhs.baru`], serta 2 nonaktif alumni/cuti).
  - Mengisi 12 pemindaian (`scan_run` + `risk_score`) lintas 1 tahun/3 semester, 200+ sesi bimbingan dengan jam mulai–selesai, 90+ konseling lintas 4 triwulan (I–IV), eskalasi aktif & selesai, log notifikasi WA + failover Email, serta audit log 1 tahun.
- Lockout login (`checkLoginLockout`) dipetakan per `user:<user_id>` (mencegah bypass antara `username` dan `NIM`), dan setiap percobaan login gagal atau penguncian akun dicatat di `audit_log`.
- `bimbingan_log` menyimpan sesi bimbingan lengkap dengan `jam_mulai`, `jam_selesai` (`TIME`), `milestone_diperbarui`, dan `tahap_milestone`. Validasi pencatatan mewajibkan `jam_selesai > jam_mulai` serta urutan milestone (tidak boleh melompat atau mundur), menghitung `hari_tanpa_bimbingan` secara dinamis dari `CURRENT_DATE - MAX(tgl_bimbingan)`, dan langsung menghitung ulang skor risiko mahasiswa (`RiskService.recalculateStudentRisk`).
- `counseling_log` adalah catatan konseling yang terpisah dari `bimbingan_log` dengan validasi tanggal (WIB, tidak di masa depan, target >= tanggal pertemuan); konseling TA dicatat dengan `jenis_konseling = 'TA'`.
- `risk_score` merupakan snapshot per mahasiswa per pemindaian; mahasiswa yang belum pernah dipindai ditampilkan dengan status `BELUM_DIPINDAI`.
- UKT hanya ditampilkan sebagai status `LUNAS`/`MENUNGGAK` (beserta keterangan memblokir/tidak), tanpa nominal (BRL-14), di seluruh UI dan seluruh laporan PDF.
- Eskalasi aktif di dashboard Kaprodi hanya menampilkan mahasiswa berstatus risiko `MERAH`/`KUNING`, dan catatan keputusan tindak lanjut wajib diisi.
- **Pelaporan PDF untuk seluruh 5 peran** dibangun terpusat dengan helper `src/utils/pdf-report.util.ts` (kop resmi berlogo `src/assets/logo-undika.png`, KPI cards, tabel ber-padding lega dengan border vertikal/horizontal & warna status, tanggal WIB akurat, serta footer `Halaman X dari Y`):
  - **Kartu Bimbingan Tugas Akhir** diadaptasi dari template PPKP Universitas Dinamika (`docs/Pusat Pelayanan Kerja Praktik (PPKP) Univeristas Dinamika.docx`), kolom disesuaikan dengan aplikasi (No, Tanggal, Jam mulai–selesai, Materi Bimbingan & Catatan Revisi, Update Milestone — tanpa kolom tanda tangan mahasiswa & paraf dosen), terintegrasi langsung di laporan Mahasiswa dan laporan Dosbing serta tersedia sebagai unduhan standalone per mahasiswa.
  - **Mahasiswa**: `/students/me/report/pdf` (Laporan EWS pribadi + lampiran Kartu Bimbingan TA) & `/students/me/kartu-bimbingan/pdf`.
  - **Dosbing TA**: `/dosbing/report/pdf` (rekap progres + konseling TA + Kartu Bimbingan tiap mahasiswa bimbingan aktif) & `/dosbing/bimbingan/:nim/kartu-bimbingan/pdf`.
  - **Dosen Wali**: `/doswal/laporan-konseling/pdf` (KPI, daftar prioritas mahasiswa berisiko Kuning/Merah + status konseling periode ini, rekap konseling triwulan, & pengesahan ganda Doswal/Kaprodi).
  - **Kaprodi**: `/reports/export?format=pdf` (KPI, 3 grafik vektor, sebaran risiko per angkatan, analisis faktor pemicu utama, daftar eskalasi & keputusan prodi, serta daftar mahasiswa Red Alert).
  - **Sekretaris Pimpinan**: `/audit-logs/report/pdf` (kesehatan Scanner/WA/SMTP, cakupan lintas prodi, konfigurasi aturan aktif, 10 riwayat scan terakhir, ringkasan & tabel append-only audit log) + akses `/reports/export?format=pdf`.
- Semua tabel HTML di dashboard menggunakan pagination 10 baris per halaman.
- Konfigurasi parameter EWS (`PUT /api/v1/config`) menyimpan bobot 4 pilar, `BATAS_KUNING`, `BATAS_MERAH`, `JADWAL_SCAN`, `N_HARI`, dan `M_HARI`.
- Kartu kesehatan layanan di dashboard Sekretaris Pimpinan (Background Scanner, WhatsApp API, Email SMTP) diambil secara dinamis dari `GET /api/v1/audit-logs/health` berdasarkan `scan_run`, `notification_log`, dan konfigurasi env aktif.
- Integrasi WhatsApp aktif memakai **Fonnte API** dengan failover otomatis ke **Email SMTP (Nodemailer)**; blok kode Meta WhatsApp Cloud API tersedia (sementara di-comment) di `whatsapp.adapter.ts`.
- Jangan menaruh kredensial, token, atau isi `.env` ke dokumentasi atau source control.

## Area implementasi utama

- Backend dan skema: `src/`
- Aset PDF backend: `src/assets/logo-undika.png` (disalin ke `dist/assets` di `Dockerfile`)
- Helper & template PDF: `src/utils/pdf-report.util.ts`
- Frontend React: `frontend/src/`
- Aturan PostgreSQL: `src/database/schema.sql`
- API dan middleware: `src/app.ts`, `src/modules/`, `src/middlewares/`
- Dashboard role: `frontend/src/roles/`
- Klien API frontend: `frontend/src/api.js`
- Dokumen analisis, perancangan, & template Kartu Bimbingan: `docs/`

## Menjalankan dan memvalidasi

Backend memakai PostgreSQL `ews_db` secara default dan API default berjalan pada port `5000`.

```bash
npm run build
node dist/database/migrate.js
node dist/database/seed.js
npm run dev
```

Frontend:

```bash
cd frontend
npm run dev
npm run build
npm run lint
```

`npm run test:api` menjalankan pengujian integrasi terhadap database pada `.env`. Suite tersebut melakukan operasi tulis, termasuk pemindaian dan pembaruan eskalasi; jalankan hanya pada database pengembangan yang aman.
