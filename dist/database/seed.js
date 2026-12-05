"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const database_1 = require("../config/database");
const risk_service_1 = require("../modules/risk/risk.service");
const logger_util_1 = require("../utils/logger.util");
const DOSBING_PRIMARY_NIDN = '0705058305';
const DOSBING_SECONDARY_NIDN = '9999999999';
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
    const roleNames = ['MAHASISWA', 'DOSEN_WALI', 'DOSBING_TA', 'KAPRODI', 'SEKRETARIS_PIMPINAN'];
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
        { nidn: '0701018501', nama: 'Bagus Tilas Hidayatullah, S.Kom., M.Kom.', username: 'doswal', roles: ['DOSEN_WALI'] },
        { nidn: '0702028602', nama: 'Diana Rahmawati, S.T., M.T.', username: 'doswal.diana', roles: ['DOSEN_WALI'] },
        { nidn: DOSBING_PRIMARY_NIDN, nama: 'Rizky Pratama, S.Kom., M.Kom.', username: 'dosbing', roles: ['DOSBING_TA'] },
        { nidn: DOSBING_SECONDARY_NIDN, nama: 'Dosen Pembimbing Demo 2', username: 'dosbing2', roles: ['DOSBING_TA'] },
        { nidn: '0703038003', nama: 'Dr. Hendra Wijaya, M.Kom.', username: 'kaprodi.si', roles: ['KAPRODI'] },
    ];
    for (const d of dosenList) {
        await (0, database_1.query)(`INSERT INTO dosen (nidn, nama, prodi_id, email, no_wa)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (nidn) DO UPDATE SET nama = EXCLUDED.nama`, [d.nidn, d.nama, prodiId, `${d.username}@dinamika.ac.id`, '081234567890']);
        const uRes = await (0, database_1.query)(`INSERT INTO users (username, password_hash, nama, nidn, prodi_id)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (nidn) DO UPDATE
         SET username = EXCLUDED.username, password_hash = EXCLUDED.password_hash,
             nama = EXCLUDED.nama, prodi_id = EXCLUDED.prodi_id
       RETURNING user_id`, [d.username, passwordHash, d.nama, d.nidn, prodiId]);
        await (0, database_1.query)(`DELETE FROM user_roles WHERE user_id = $1`, [uRes.rows[0].user_id]);
        for (const rName of d.roles) {
            await (0, database_1.query)(`INSERT INTO user_roles (user_id, role_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`, [uRes.rows[0].user_id, roleMap[rName]]);
        }
    }
    // Sekretaris Pimpinan
    const sekpimRes = await (0, database_1.query)(`INSERT INTO users (username, password_hash, nama, prodi_id)
     VALUES ('sekpim', $1, 'Sekretaris Pimpinan', $2)
     ON CONFLICT (username) DO UPDATE SET password_hash = EXCLUDED.password_hash, nama = EXCLUDED.nama
     RETURNING user_id`, [passwordHash, prodiId]);
    await (0, database_1.query)(`INSERT INTO user_roles (user_id, role_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`, [sekpimRes.rows[0].user_id, roleMap['SEKRETARIS_PIMPINAN']]);
    // Use the existing student linked to the demo account; never seed student profiles.
    const demoStudentRes = await (0, database_1.query)(`
    SELECT m.nim
    FROM mahasiswa m
    JOIN users u ON u.nim = m.nim
    JOIN user_roles ur ON ur.user_id = u.user_id
    JOIN roles r ON r.role_id = ur.role_id
    WHERE u.username = 'mahasiswa'
      AND r.nama_role = 'MAHASISWA'
      AND m.status_aktif = TRUE
    LIMIT 1
  `);
    if (demoStudentRes.rows.length === 0) {
        throw new Error('Akun demo mahasiswa harus sudah terhubung ke mahasiswa aktif sebelum seeding.');
    }
    const demoStudentNim = demoStudentRes.rows[0].nim;
    const tahapList = [
        { urutan: 1, tahap: 'Proposal', ket: 'Judul & pembimbing disetujui' },
        { urutan: 2, tahap: 'Sempro', ket: 'Lulus seminar proposal' },
        { urutan: 3, tahap: 'Bimbingan', ket: 'Proses bimbingan rutin' },
        { urutan: 4, tahap: 'Semhas', ket: 'Syarat: min. 8 bimbingan' },
        { urutan: 5, tahap: 'Sidang', ket: 'Syarat: lulus Semhas & bebas E' },
        { urutan: 6, tahap: 'Yudisium', ket: 'Syarat: Bebas Pustaka, TOEFL, SSKM' },
    ];
    await (0, database_1.query)(`INSERT INTO relasi_bimbingan (nim, nidn, jenis, is_aktif)
     VALUES ($1, '0701018501', 'DOSEN_WALI', true)
     ON CONFLICT DO NOTHING`, [demoStudentNim]);
    await (0, database_1.query)(`INSERT INTO tugas_akhir (nim, judul, jml_perpanjangan, bimbingan_terverifikasi, bimbingan_minimal, hari_tanpa_bimbingan)
     VALUES ($1, 'Tugas Akhir Mahasiswa', 0, 0, 8, 0)
     ON CONFLICT (nim) DO NOTHING`, [demoStudentNim]);
    const taRes = await (0, database_1.query)(`SELECT ta_id FROM tugas_akhir WHERE nim = $1`, [demoStudentNim]);
    const demoTaId = taRes.rows[0].ta_id;
    const taStudentsRes = await (0, database_1.query)(`
    SELECT m.nim
    FROM mahasiswa m
    JOIN tugas_akhir ta ON ta.nim = m.nim
    WHERE m.status_aktif = TRUE
    ORDER BY m.nim
  `);
    const taStudents = taStudentsRes.rows;
    const splitIndex = Math.ceil(taStudents.length / 2);
    if (taStudents.length > 0) {
        const studentNims = taStudents.map((student) => student.nim);
        await (0, database_1.withTransaction)(async (client) => {
            await client.query(`UPDATE relasi_bimbingan
         SET is_aktif = FALSE
         WHERE jenis = 'DOSBING_TA' AND is_aktif = TRUE AND nim = ANY($1::varchar[])`, [studentNims]);
            for (let index = 0; index < taStudents.length; index += 1) {
                const nidn = index < splitIndex ? DOSBING_PRIMARY_NIDN : DOSBING_SECONDARY_NIDN;
                await client.query(`INSERT INTO relasi_bimbingan (nim, nidn, jenis, is_aktif)
           VALUES ($1, $2, 'DOSBING_TA', TRUE)`, [taStudents[index].nim, nidn]);
            }
        });
    }
    for (const t of tahapList) {
        await (0, database_1.query)(`INSERT INTO ta_milestone (ta_id, urutan, tahap, status, durasi, keterangan)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (ta_id, urutan) DO NOTHING`, [demoTaId, t.urutan, t.tahap, t.urutan === 1 ? 'AKTIF' : 'MENUNGGU', '-', t.ket]);
    }
    const existingAp = await (0, database_1.query)(`SELECT COUNT(*) FROM action_plan WHERE nim = $1`, [demoStudentNim]);
    if (parseInt(existingAp.rows[0].count, 10) === 0) {
        await (0, database_1.query)(`INSERT INTO action_plan (nim, judul, deskripsi, tag, tag_type, selesai) VALUES
       ($1, 'Jadwalkan bimbingan TA', 'Hubungi dosen pembimbing untuk sesi bimbingan rutin berikutnya', 'Prioritas tinggi', 'danger', false),
       ($1, 'Selesaikan minimal 8 sesi bimbingan', 'Penuhi syarat bimbingan terverifikasi untuk daftar Semhas/Sidang', '14 hari', 'warning', false),
       ($1, 'Lengkapi 100 poin SSKM', 'Ikuti kegiatan kemahasiswaan atau seminar terverifikasi prodi', '30 hari', 'warning', false)`, [demoStudentNim]);
    }
    // 5. Counseling dan bimbingan lintas triwulan untuk data demo
    const existingCns = await (0, database_1.query)(`SELECT COUNT(*) FROM counseling_log`);
    if (parseInt(existingCns.rows[0].count, 10) === 0) {
        await (0, database_1.query)(`INSERT INTO counseling_log (nim, nidn, tanggal, target, kendala, rekomendasi, jenis_konseling) VALUES
       ($1, '0701018501', make_date(EXTRACT(YEAR FROM CURRENT_DATE)::int, 2, 14), make_date(EXTRACT(YEAR FROM CURRENT_DATE)::int, 3, 1),
        'Kesulitan mengambil data lapangan dan jadwal kerja paruh waktu bentrok kuliah pagi.',
        'Susun jadwal pengambilan data dan konsultasi mingguan dengan dosen wali.', 'AKADEMIK'),
       ($1, '0701018501', make_date(EXTRACT(YEAR FROM CURRENT_DATE)::int, 5, 15), make_date(EXTRACT(YEAR FROM CURRENT_DATE)::int, 5, 29),
        'Nilai mata kuliah prasyarat dan tunggakan administrasi menghambat progres studi.',
        'Buat rencana pengulangan mata kuliah dan konsultasikan bantuan administrasi.', 'AKADEMIK'),
       ($1, '${DOSBING_PRIMARY_NIDN}', make_date(EXTRACT(YEAR FROM CURRENT_DATE)::int, 8, 20), make_date(EXTRACT(YEAR FROM CURRENT_DATE)::int, 8, 27),
        'Analisis data TA belum selesai dan revisi metodologi masih terbuka.',
        'Selesaikan analisis data dan kirim revisi metodologi sebelum pertemuan berikutnya.', 'TA'),
       ($1, '0701018501', make_date(EXTRACT(YEAR FROM CURRENT_DATE)::int, 11, 18), make_date(EXTRACT(YEAR FROM CURRENT_DATE)::int, 12, 2),
        'Jadwal kuliah dan konsultasi akademik belum tersusun konsisten.',
        'Buat jadwal belajar mingguan dan tinjau kembali pada awal Desember.', 'AKADEMIK')`, [demoStudentNim]);
    }
    const existingBimbingan = await (0, database_1.query)(`SELECT COUNT(*) FROM bimbingan_log WHERE ta_id = $1`, [demoTaId]);
    if (parseInt(existingBimbingan.rows[0].count, 10) === 0) {
        await (0, database_1.query)(`INSERT INTO bimbingan_log (
         ta_id, nidn, tgl_bimbingan, topik, catatan, milestone_diperbarui, tahap_milestone
       )
       SELECT $1, '${DOSBING_PRIMARY_NIDN}', sample.tgl_bimbingan::date,
              sample.topik, sample.catatan, FALSE, NULL
       FROM (VALUES
        (make_date(EXTRACT(YEAR FROM CURRENT_DATE)::int, 2, 12), 'Penyusunan proposal', 'Perjelas rumusan masalah dan batasan penelitian.'),
        (make_date(EXTRACT(YEAR FROM CURRENT_DATE)::int, 5, 12), 'Seminar proposal', 'Tambahkan sumber data dan rincian metode.'),
        (make_date(EXTRACT(YEAR FROM CURRENT_DATE)::int, 8, 18), 'Evaluasi progres TA', 'Perbaiki rancangan eksperimen dan jadwalkan konsultasi.'),
        (make_date(EXTRACT(YEAR FROM CURRENT_DATE)::int, 11, 14), 'Revisi hasil', 'Lengkapi pembahasan dan siapkan draft bab akhir.')
       ) AS sample(tgl_bimbingan, topik, catatan)`, [demoTaId]);
    }
    // 6. Escalations awal
    const existingEsc = await (0, database_1.query)(`SELECT COUNT(*) FROM escalations`);
    if (parseInt(existingEsc.rows[0].count, 10) === 0) {
        await (0, database_1.query)(`INSERT INTO escalations (nim, hari, pemicu, keterangan, ditindaklanjuti) VALUES
       ($1, 18, 'Bimbingan belum tercatat', 'Dosen wali perlu meninjau progres mahasiswa demo', false),
       ($1, 16, 'Perlu tindak lanjut akademik', 'Prodi perlu meninjau progres mahasiswa demo', false)`, [demoStudentNim]);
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
