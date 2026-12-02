"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const database_1 = require("../config/database");
const risk_service_1 = require("../modules/risk/risk.service");
const logger_util_1 = require("../utils/logger.util");
async function seedData() {
    logger_util_1.logger.info('Memulai seeding database EWS baru...');
    // 1. Program Studi
    await (0, database_1.query)(`
    INSERT INTO program_studi (kode_prodi, nama_prodi, fakultas)
    VALUES ('SI', 'S1 Sistem Informasi', 'Fakultas Teknologi dan Informatika')
    ON CONFLICT (kode_prodi) DO NOTHING
  `);
    const prodiRes = await (0, database_1.query)(`SELECT prodi_id FROM program_studi WHERE kode_prodi = 'SI'`);
    const prodiId = prodiRes.rows[0].prodi_id;
    // 2. Roles
    const roleNames = ['MAHASISWA', 'DOSEN_WALI', 'DOSBING_TA', 'KAPRODI', 'KOORD_TA', 'ADMIN'];
    for (const r of roleNames) {
        await (0, database_1.query)(`INSERT INTO roles (nama_role) VALUES ($1) ON CONFLICT (nama_role) DO NOTHING`, [r]);
    }
    const rolesRes = await (0, database_1.query)(`SELECT role_id, nama_role FROM roles`);
    const roleMap = {};
    for (const r of rolesRes.rows)
        roleMap[r.nama_role] = r.role_id;
    const passwordHash = await bcryptjs_1.default.hash('password123', 10);
    // 3. Dosen
    const dosenList = [
        { nidn: '0701018501', nama: 'Bagus Tilas Hidayatullah, S.Kom., M.Kom.', username: 'doswal.bagus', roles: ['DOSEN_WALI', 'DOSBING_TA'] },
        { nidn: '0702028602', nama: 'Diana Rahmawati, S.T., M.T.', username: 'doswal.diana', roles: ['DOSEN_WALI'] },
        { nidn: '0703038003', nama: 'Dr. Hendra Wijaya, M.Kom.', username: 'kaprodi.si', roles: ['KAPRODI'] },
        { nidn: '0704048204', nama: 'Ir. Ratna Sari, M.T.', username: 'koord.ta', roles: ['KOORD_TA'] },
    ];
    for (const d of dosenList) {
        await (0, database_1.query)(`INSERT INTO dosen (nidn, nama, prodi_id, email, no_wa)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (nidn) DO UPDATE SET nama = EXCLUDED.nama`, [d.nidn, d.nama, prodiId, `${d.username}@dinamika.ac.id`, '081234567890']);
        const uRes = await (0, database_1.query)(`INSERT INTO users (username, password_hash, nama, nidn, prodi_id)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (username) DO UPDATE SET password_hash = EXCLUDED.password_hash, nama = EXCLUDED.nama
       RETURNING user_id`, [d.username, passwordHash, d.nama, d.nidn, prodiId]);
        for (const rName of d.roles) {
            await (0, database_1.query)(`INSERT INTO user_roles (user_id, role_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`, [uRes.rows[0].user_id, roleMap[rName]]);
        }
    }
    // Admin
    const adminRes = await (0, database_1.query)(`INSERT INTO users (username, password_hash, nama, prodi_id)
     VALUES ('admin', $1, 'Administrator Sistem', $2)
     ON CONFLICT (username) DO UPDATE SET password_hash = EXCLUDED.password_hash
     RETURNING user_id`, [passwordHash, prodiId]);
    await (0, database_1.query)(`INSERT INTO user_roles (user_id, role_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`, [adminRes.rows[0].user_id, roleMap['ADMIN']]);
    // 4. Mahasiswa
    const mhsList = [
        {
            nim: '24410100007', nama: 'Michael Christopher', angkatan: 2022, semester: 8, sisa: 6,
            ipk: 3.24, sks: 132, e: 0, ketE: 'Tidak ada nilai E', toefl: 468, sskm: 75,
            ukt: 'LUNAS', blokir: false, pustaka: false, presensi: 76,
            judul: 'Rancang Bangun Early Warning System Keterlambatan Kelulusan',
            perpanjangan: 0, bimb: 5, macet: 38, tahapAktif: 3, doswal: '0701018501'
        },
        {
            nim: '24410100013', nama: 'Novian Ardi Zulfikar', angkatan: 2022, semester: 8, sisa: 4,
            ipk: 2.68, sks: 118, e: 1, ketE: 'Riset Operasi (1 matkul perlu diulang)', toefl: 430, sskm: 85,
            ukt: 'LUNAS', blokir: false, pustaka: false, presensi: 68,
            judul: 'Implementasi Machine Learning untuk Prediksi Kelulusan',
            perpanjangan: 1, bimb: 3, macet: 47, tahapAktif: 2, doswal: '0701018501'
        },
        {
            nim: '24410100015', nama: 'Dimitri Yusuf Prabowo', angkatan: 2021, semester: 10, sisa: 2,
            ipk: 2.85, sks: 126, e: 0, ketE: 'Tidak ada nilai E', toefl: 455, sskm: 70,
            ukt: 'MENUNGGAK', blokir: true, pustaka: false, presensi: 72,
            judul: 'Analisis Sentimen Media Sosial Menggunakan BERT',
            perpanjangan: 2, bimb: 2, macet: 34, tahapAktif: 1, doswal: '0701018501'
        },
        {
            nim: '24410100016', nama: 'Farrel Endra Asrory', angkatan: 2022, semester: 8, sisa: 6,
            ipk: 3.45, sks: 136, e: 0, ketE: 'Tidak ada nilai E', toefl: 490, sskm: 90,
            ukt: 'LUNAS', blokir: false, pustaka: false, presensi: 84,
            judul: 'Sistem Informasi Manajemen Proyek Berbasis Web',
            perpanjangan: 0, bimb: 6, macet: 31, tahapAktif: 4, doswal: '0701018501'
        },
        {
            nim: '24410100017', nama: 'Rafi Firdaus Fauzi', angkatan: 2022, semester: 8, sisa: 6,
            ipk: 3.72, sks: 140, e: 0, ketE: 'Tidak ada nilai E', toefl: 520, sskm: 115,
            ukt: 'LUNAS', blokir: false, pustaka: true, presensi: 94,
            judul: 'Audit Sistem Informasi Menggunakan Framework COBIT 2019',
            perpanjangan: 0, bimb: 9, macet: 5, tahapAktif: 6, doswal: '0702028602'
        },
        {
            nim: '26410105001', nama: 'Bagus Tilas Mahasiswa', angkatan: 2023, semester: 6, sisa: 8,
            ipk: 3.60, sks: 110, e: 0, ketE: 'Tidak ada nilai E', toefl: 480, sskm: 105,
            ukt: 'LUNAS', blokir: false, pustaka: false, presensi: 92,
            judul: 'Pengembangan Dashboard Analitik Akademik',
            perpanjangan: 0, bimb: 8, macet: 7, tahapAktif: 4, doswal: '0701018501'
        },
    ];
    const tahapList = [
        { urutan: 1, tahap: 'Proposal', ket: 'Judul & pembimbing disetujui' },
        { urutan: 2, tahap: 'Sempro', ket: 'Lulus seminar proposal' },
        { urutan: 3, tahap: 'Bimbingan', ket: 'Proses bimbingan rutin' },
        { urutan: 4, tahap: 'Semhas', ket: 'Syarat: min. 8 bimbingan' },
        { urutan: 5, tahap: 'Sidang', ket: 'Syarat: lulus Semhas & bebas E' },
        { urutan: 6, tahap: 'Yudisium', ket: 'Syarat: Bebas Pustaka, TOEFL, SSKM' },
    ];
    for (const m of mhsList) {
        await (0, database_1.query)(`INSERT INTO mahasiswa (nim, nama, prodi_id, angkatan, semester, sisa_masa_studi, ipk, sks_lulus, jml_nilai_e, ket_nilai_e, skor_toefl, poin_sskm, status_ukt, memblokir_pendaftaran, bebas_pustaka, presensi_terendah, no_wa, email)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18)
       ON CONFLICT (nim) DO UPDATE SET nama = EXCLUDED.nama, ipk = EXCLUDED.ipk, presensi_terendah = EXCLUDED.presensi_terendah`, [m.nim, m.nama, prodiId, m.angkatan, m.semester, m.sisa, m.ipk, m.sks, m.e, m.ketE, m.toefl, m.sskm, m.ukt, m.blokir, m.pustaka, m.presensi, '08123456789', `${m.nim}@dinamika.ac.id`]);
        const uRes = await (0, database_1.query)(`INSERT INTO users (username, password_hash, nama, nim, prodi_id)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (username) DO UPDATE SET password_hash = EXCLUDED.password_hash
       RETURNING user_id`, [m.nim, passwordHash, m.nama, m.nim, prodiId]);
        await (0, database_1.query)(`INSERT INTO user_roles (user_id, role_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`, [uRes.rows[0].user_id, roleMap['MAHASISWA']]);
        await (0, database_1.query)(`INSERT INTO relasi_bimbingan (nim, nidn, jenis, is_aktif) VALUES ($1, $2, 'DOSEN_WALI', true) ON CONFLICT DO NOTHING`, [m.nim, m.doswal]);
        const taRes = await (0, database_1.query)(`INSERT INTO tugas_akhir (nim, judul, jml_perpanjangan, bimbingan_terverifikasi, bimbingan_minimal, hari_tanpa_bimbingan)
       VALUES ($1, $2, $3, $4, 8, $5)
       ON CONFLICT (nim) DO UPDATE SET bimbingan_terverifikasi = EXCLUDED.bimbingan_terverifikasi, hari_tanpa_bimbingan = EXCLUDED.hari_tanpa_bimbingan
       RETURNING ta_id`, [m.nim, m.judul, m.perpanjangan, m.bimb, m.macet]);
        const taId = taRes.rows[0].ta_id;
        for (const t of tahapList) {
            const st = t.urutan < m.tahapAktif ? 'SELESAI' : t.urutan === m.tahapAktif ? 'AKTIF' : 'MENUNGGU';
            const dur = st === 'SELESAI' ? '14 hari' : st === 'AKTIF' ? `${m.macet} hari` : '-';
            await (0, database_1.query)(`INSERT INTO ta_milestone (ta_id, urutan, tahap, status, durasi, keterangan)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (ta_id, urutan) DO UPDATE SET status = EXCLUDED.status, durasi = EXCLUDED.durasi`, [taId, t.urutan, t.tahap, st, dur, t.ket]);
        }
        // Action plans
        const existingAp = await (0, database_1.query)(`SELECT COUNT(*) FROM action_plan WHERE nim = $1`, [m.nim]);
        if (parseInt(existingAp.rows[0].count, 10) === 0) {
            await (0, database_1.query)(`INSERT INTO action_plan (nim, judul, deskripsi, tag, tag_type, selesai) VALUES
         ($1, 'Jadwalkan bimbingan TA', 'Hubungi dosen pembimbing untuk sesi bimbingan rutin berikutnya', 'Prioritas tinggi', 'danger', false),
         ($1, 'Selesaikan minimal 8 sesi bimbingan', 'Penuhi syarat bimbingan terverifikasi untuk daftar Semhas/Sidang', '14 hari', 'warning', $2),
         ($1, 'Lengkapi 100 poin SSKM', 'Ikuti kegiatan kemahasiswaan atau seminar terverifikasi prodi', '30 hari', 'warning', $3)`, [m.nim, m.bimb >= 8, m.sskm >= 100]);
        }
    }
    // 5. Counseling Log awal
    const existingCns = await (0, database_1.query)(`SELECT COUNT(*) FROM counseling_log`);
    if (parseInt(existingCns.rows[0].count, 10) === 0) {
        await (0, database_1.query)(`INSERT INTO counseling_log (nim, nidn, tanggal, target, kendala, rekomendasi)
       VALUES ('24410100013', '0701018501', CURRENT_DATE - INTERVAL '5 days', CURRENT_DATE + INTERVAL '9 days',
       'Kesulitan mengambil data lapangan dan jadwal kerja paruh waktu bentrok kuliah pagi.',
       'Wajib bimbingan TA minimal 1x/minggu dan ajukan surat izin riset ke prodi.')`);
    }
    // 6. Escalations awal
    const existingEsc = await (0, database_1.query)(`SELECT COUNT(*) FROM escalations`);
    if (parseInt(existingEsc.rows[0].count, 10) === 0) {
        await (0, database_1.query)(`INSERT INTO escalations (nim, hari, pemicu, keterangan, ditindaklanjuti) VALUES
       ('24410100013', 18, 'Bimbingan macet 47 hari • Presensi 68%', 'Dosen wali belum merespons eskalasi N=3 hari', false),
       ('24410100015', 16, 'Perpanjangan TA 2 semester • Tunggakan UKT', 'Memerlukan surat peringatan akademik tingkat prodi', false)`);
    }
    // 7. Config Rule
    const defaultConfigs = [
        ['BOBOT_TA', 40],
        ['BOBOT_AKADEMIK', 30],
        ['BOBOT_SSKM', 15],
        ['BOBOT_KEUANGAN', 15],
        ['BATAS_KUNING', 40],
        ['BATAS_MERAH', 70],
        ['N_HARI', 3],
        ['M_HARI', 14],
    ];
    for (const [param, val] of defaultConfigs) {
        await (0, database_1.query)(`INSERT INTO config_rule (parameter, nilai) VALUES ($1, $2) ON CONFLICT (parameter) DO NOTHING`, [param, val]);
    }
    // 8. Jalankan pemindaian risiko awal
    await risk_service_1.RiskService.runScan('MANUAL');
    logger_util_1.logger.info('Seeding database EWS baru selesai!');
}
seedData()
    .then(() => process.exit(0))
    .catch((err) => {
    console.error('Seed error:', err);
    process.exit(1);
});
