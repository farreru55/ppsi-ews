# Project Memory

## Tujuan

EWS membantu Universitas Dinamika mendeteksi risiko keterlambatan kelulusan, memantau progres Tugas Akhir, dan mengoordinasikan tindak lanjut antara mahasiswa, dosen, Kaprodi, dan Sekretaris Pimpinan.

## Peran

- `MAHASISWA`
- `DOSEN_WALI`
- `DOSBING_TA`
- `KAPRODI`
- `SEKRETARIS_PIMPINAN`

Otorisasi dan cakupan data wajib tetap mengikuti peran serta relasi aktif. Dosen Wali menggunakan relasi `jenis = 'DOSEN_WALI'`; Dosen Pembimbing TA menggunakan `jenis = 'DOSBING_TA'`.

## Keputusan dan kondisi penting

- Skema basis data terdiri dari **18 tabel** di `src/database/schema.sql`, dengan 3 *trigger append-only* (`prevent_ews_log_mutation()`) pada `counseling_log`, `bimbingan_log`, dan `audit_log`.
- Seeder (`npm run seed`) berjalan idempoten pada database baru maupun lama: otomatis membuat profil dan akun demo yang belum ada (`ON CONFLICT DO NOTHING`) tanpa menimpa profil mahasiswa yang sudah ada.
- Lockout login (`checkLoginLockout`) dipetakan per `user:<user_id>` (mencegah bypass antara `username` dan `NIM`), dan setiap percobaan login gagal atau penguncian akun dicatat di `audit_log`.
- Data bimbingan TA Dosbing dibatasi ke relasi aktif milik NIDN yang login. Demo memiliki akun `dosbing` dan `dosbing2`.
- `bimbingan_log` menyimpan sesi bimbingan, termasuk `milestone_diperbarui` dan `tahap_milestone`. Pencatatan bimbingan memvalidasi urutan milestone (tidak boleh melompat atau mundur), menghitung `hari_tanpa_bimbingan` secara dinamis dari `CURRENT_DATE - MAX(tgl_bimbingan)`, dan langsung menghitung ulang skor risiko mahasiswa (`RiskService.recalculateStudentRisk`).
- `counseling_log` adalah catatan konseling yang terpisah dari `bimbingan_log` dengan validasi tanggal (WIB, tidak di masa depan, target >= tanggal pertemuan); konseling TA dicatat dengan `jenis_konseling = 'TA'`.
- `risk_score` merupakan snapshot per mahasiswa per pemindaian; mahasiswa yang belum pernah dipindai ditampilkan dengan status `BELUM_DIPINDAI`.
- UKT hanya ditampilkan sebagai status `LUNAS`/`MENUNGGAK` (beserta keterangan memblokir/tidak), tanpa nominal (BRL-14).
- Eskalasi aktif di dashboard Kaprodi hanya menampilkan mahasiswa berstatus risiko `MERAH`/`KUNING`, dan catatan keputusan tindak lanjut wajib diisi.
- Ekspor laporan Kaprodi dan Dosen Wali menghasilkan PDF (via `pdfkit`) dengan penamaan file berbasis tanggal lokal WIB.
- Semua tabel HTML di dashboard menggunakan pagination 10 baris per halaman.
- Konfigurasi parameter EWS (`PUT /api/v1/config`) menyimpan bobot 4 pilar, `BATAS_KUNING`, `BATAS_MERAH`, `JADWAL_SCAN`, `N_HARI`, dan `M_HARI`.
- Kartu kesehatan layanan di dashboard Sekretaris Pimpinan (Background Scanner, WhatsApp API, Email SMTP) diambil secara dinamis dari `GET /api/v1/audit-logs/health` berdasarkan `scan_run`, `notification_log`, dan konfigurasi env aktif.
- Integrasi WhatsApp aktif memakai **Fonnte API** dengan failover otomatis ke **Email SMTP (Nodemailer)**; blok kode Meta WhatsApp Cloud API tersedia (sementara di-comment) di `whatsapp.adapter.ts`.
- Jangan menaruh kredensial, token, atau isi `.env` ke dokumentasi atau source control.

## Area implementasi utama

- Backend dan skema: `src/`
- Frontend React: `frontend/src/`
- Aturan PostgreSQL: `src/database/schema.sql`
- API dan middleware: `src/app.ts`, `src/modules/`, `src/middlewares/`
- Dashboard role: `frontend/src/roles/`
- Klien API frontend: `frontend/src/api.js`
- Dokumen analisis & perancangan (BRD, Proposal, SRS, SDD): `docs/`

## Menjalankan dan memvalidasi

Backend memakai PostgreSQL `ews_db` secara default dan API default berjalan pada port `5000`.

```bash
npm run migrate
npm run seed
npm run dev
npm run build
```

Frontend:

```bash
cd frontend
npm run dev
npm run build
```

`npm run test:api` menjalankan pengujian integrasi terhadap database pada `.env`. Suite tersebut melakukan operasi tulis, termasuk pemindaian dan pembaruan eskalasi; jalankan hanya pada database pengembangan yang aman.
