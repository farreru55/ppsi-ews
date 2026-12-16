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

- Seeder memakai data mahasiswa yang sudah ada dan tidak membuat atau memperbarui baris `mahasiswa`.
- Data bimbingan TA Dosbing dibatasi ke relasi aktif milik NIDN yang login. Demo memiliki akun `dosbing` dan `dosbing2`.
- `bimbingan_log` menyimpan sesi bimbingan, termasuk `milestone_diperbarui` dan `tahap_milestone`. Untuk log lama, nilai milestone yang `NULL` berarti **belum tercatat**, bukan berarti tidak ada perubahan.
- `counseling_log` adalah catatan konseling yang terpisah dari `bimbingan_log`; konseling TA tetap dicatat dengan `jenis_konseling = 'TA'`.
- `risk_score` merupakan snapshot per mahasiswa per pemindaian; jumlah baris bertambah seiring pemindaian.
- UKT hanya ditampilkan sebagai status `LUNAS`/`MENUNGGAK`, tanpa nominal.
- Ekspor laporan Kaprodi saat ini menghasilkan PDF (bukan Excel) dengan grafik distribusi risiko, bottleneck TA, dan tren KTW.
- Semua tabel HTML di dashboard menggunakan pagination 10 baris per halaman.
- Kartu kesehatan layanan di dashboard Sekretaris Pimpinan (Background Scanner, WhatsApp API, Email SMTP) diambil secara dinamis dari `GET /api/v1/audit-logs/health` berdasarkan `scan_run`, `notification_log`, dan konfigurasi env aktif.
- Integrasi WhatsApp aktif memakai Fonnte API; konfigurasi & blok kode Meta WhatsApp Cloud API tersedia (sementara dinonaktifkan/di-comment) di `whatsapp.adapter.ts`.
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
