"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.seedSimulationData = void 0;
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const environment_1 = require("../config/environment");
const database_1 = require("../config/database");
const simulationTables = [
    'program_studi',
    'semester',
    'mahasiswa',
    'dosen',
    'relasi_bimbingan',
    'mata_kuliah',
    'tugas_akhir',
    'ta_milestone',
    'bimbingan_log',
    'scan_run',
    'snapshot_mahasiswa',
    'presensi_matkul',
    'progres_praktikum',
    'risk_score',
    'action_plan',
    'roles',
    'users',
    'user_roles',
    'notifikasi',
    'counseling_log',
    'config_rule',
    'audit_log',
];
const demoStudents = [
    {
        nim: 'SIM202600001',
        nama: 'Simulasi Mahasiswa Aman',
        account: 'SIM202600001',
        tglMasuk: '2022-09-01',
        perpanjangan: 0,
        sisaStudi: 4,
        ipk: 3.55,
        nilaiE: 0,
        toefl: 520,
        poinSskm: 140,
        eventTerlewat: 0,
        statusUkt: 'LUNAS',
        memblokir: false,
        attendance: [{ kodeMk: 'SIM-MK-01', hadir: 14 }, { kodeMk: 'SIM-MK-02', hadir: 13 }],
        praktikumLulus: true,
        bimbingan: 8,
        hariSejakBimbingan: 5,
        currentRisk: {
            skorTa: 0, skorAkademik: 0, skorSskm: 0, skorKeuangan: 0, skorTotal: 0,
            status: 'HIJAU', overrideRed: false,
            detail: { ta: [], akademik: [], nonAkademik: [], keuangan: [] },
        },
    },
    {
        nim: 'SIM202600002',
        nama: 'Simulasi Mahasiswa Waspada',
        account: 'SIM202600002',
        tglMasuk: '2021-09-01',
        perpanjangan: 1,
        sisaStudi: 2,
        ipk: 3.05,
        nilaiE: 0,
        toefl: 480,
        poinSskm: 85,
        eventTerlewat: 0,
        statusUkt: 'LUNAS',
        memblokir: false,
        attendance: [{ kodeMk: 'SIM-MK-01', hadir: 10 }, { kodeMk: 'SIM-MK-02', hadir: 9 }],
        praktikumLulus: true,
        bimbingan: 4,
        hariSejakBimbingan: 40,
        currentRisk: {
            skorTa: 80, skorAkademik: 35, skorSskm: 30, skorKeuangan: 0, skorTotal: 47,
            status: 'KUNING', overrideRed: false,
            detail: {
                ta: [{ kode: 'BIMBINGAN_MACET', pesan: 'Log bimbingan simulasi melewati ambang' }],
                akademik: [{ kode: 'PRESENSI_RENDAH', pesan: 'Presensi simulasi di bawah ambang' }],
                nonAkademik: [{ kode: 'SSKM_BELUM_CUKUP', pesan: 'Poin SSKM simulasi di bawah ambang' }],
                keuangan: [],
            },
        },
    },
    {
        nim: 'SIM202600003',
        nama: 'Simulasi Mahasiswa Kritis',
        account: 'SIM202600003',
        tglMasuk: '2020-09-01',
        perpanjangan: 2,
        sisaStudi: 1,
        ipk: 2.45,
        nilaiE: 2,
        toefl: 410,
        poinSskm: 55,
        eventTerlewat: 2,
        statusUkt: 'MENUNGGAK',
        memblokir: true,
        attendance: [{ kodeMk: 'SIM-MK-01', hadir: 7 }, { kodeMk: 'SIM-MK-02', hadir: 8 }],
        praktikumLulus: false,
        bimbingan: 2,
        hariSejakBimbingan: 60,
        currentRisk: {
            skorTa: 80, skorAkademik: 90, skorSskm: 50, skorKeuangan: 50, skorTotal: 74,
            status: 'MERAH', overrideRed: true,
            detail: {
                ta: [{ kode: 'OVERRIDE_RED_ALERT', pesan: 'Simulasi override Red Alert: TA diperpanjang dan SSKM kurang' }],
                akademik: [{ kode: 'NILAI_E', pesan: 'Data simulasi memiliki nilai E' }, { kode: 'PRESENSI_RENDAH', pesan: 'Presensi simulasi di bawah ambang' }],
                nonAkademik: [{ kode: 'SSKM_BELUM_CUKUP', pesan: 'Poin SSKM simulasi di bawah ambang' }],
                keuangan: [{ kode: 'UKT_MENUNGGAK', pesan: 'Status UKT simulasi menunggak' }],
            },
        },
    },
    {
        nim: 'SIM202600004',
        nama: 'Simulasi Mahasiswa Pantauan',
        account: 'SIM202600004',
        tglMasuk: '2021-09-01',
        perpanjangan: 0,
        sisaStudi: 3,
        ipk: 3.1,
        nilaiE: 0,
        toefl: 455,
        poinSskm: 105,
        eventTerlewat: 0,
        statusUkt: 'LUNAS',
        memblokir: false,
        attendance: [{ kodeMk: 'SIM-MK-01', hadir: 10 }, { kodeMk: 'SIM-MK-02', hadir: 12 }],
        praktikumLulus: true,
        bimbingan: 6,
        hariSejakBimbingan: 20,
        currentRisk: {
            skorTa: 25, skorAkademik: 35, skorSskm: 0, skorKeuangan: 0, skorTotal: 20.5,
            status: 'HIJAU', overrideRed: false,
            detail: { ta: [], akademik: [], nonAkademik: [], keuangan: [] },
        },
    },
];
const configValues = [
    { parameter: 'BOBOT_TA', nilai: 40 },
    { parameter: 'BOBOT_AKADEMIK', nilai: 30 },
    { parameter: 'BOBOT_SSKM', nilai: 15 },
    { parameter: 'BOBOT_KEUANGAN', nilai: 15 },
    { parameter: 'BATAS_KUNING', nilai: 40 },
    { parameter: 'BATAS_MERAH', nilai: 70 },
    { parameter: 'PRESENSI_MIN', nilai: 75 },
    { parameter: 'ALPHA_MAKS', nilai: 2 },
    { parameter: 'BIMBINGAN_MIN', nilai: 8 },
    { parameter: 'BIMBINGAN_MACET_HARI', nilai: 30 },
    { parameter: 'PERPANJANGAN_TA_OVERRIDE', nilai: 2 },
    { parameter: 'SISA_MASA_STUDI_MIN', nilai: 2 },
    { parameter: 'SSKM_MIN', nilai: 100 },
    { parameter: 'TOEFL_MIN', nilai: 450 },
    { parameter: 'SCORE_TA_BIMBINGAN_MACET', nilai: 35 },
    { parameter: 'SCORE_TA_BIMBINGAN_KURANG', nilai: 25 },
    { parameter: 'SCORE_TA_PERPANJANGAN', nilai: 20 },
    { parameter: 'SCORE_TA_MILESTONE_TERLAMBAT', nilai: 20 },
    { parameter: 'SCORE_AKADEMIK_PRESENSI_RENDAH', nilai: 20 },
    { parameter: 'SCORE_AKADEMIK_ALPHA_TINGGI', nilai: 15 },
    { parameter: 'SCORE_AKADEMIK_NILAI_E', nilai: 35 },
    { parameter: 'SCORE_AKADEMIK_TOEFL_RENDAH', nilai: 20 },
    { parameter: 'SCORE_SSKM_POIN_KURANG', nilai: 30 },
    { parameter: 'SCORE_SSKM_EVENT_TERLEWAT', nilai: 20 },
    { parameter: 'SCORE_KEUANGAN_MENUNGGAK', nilai: 50 },
    { parameter: 'N_HARI', nilai: 3, global: true },
    { parameter: 'M_HARI', nilai: 14, global: true },
    { parameter: 'SCAN_HARI', nilai: 0, global: true },
    { parameter: 'SCAN_JAM', nilai: 1, global: true },
    { parameter: 'SCAN_MENIT', nilai: 0, global: true },
];
const firstRow = async (client, statement, values = []) => {
    const result = await client.query(statement, values);
    const row = result.rows[0];
    if (!row)
        throw new Error('Seed simulasi gagal mengambil record hasil query.');
    return row;
};
const dateDaysAgo = (days) => {
    const date = new Date();
    date.setUTCDate(date.getUTCDate() - days);
    return date.toISOString().slice(0, 10);
};
const assertSimulationTarget = () => {
    if (environment_1.env.NODE_ENV === 'production') {
        throw new Error('Seed simulasi dilarang berjalan pada NODE_ENV=production.');
    }
    if (process.env.EWS_ALLOW_SIMULATION_SEED !== 'true') {
        throw new Error('Set EWS_ALLOW_SIMULATION_SEED=true untuk mengizinkan seed database simulasi.');
    }
    if (!environment_1.env.DB_NAME.toLowerCase().includes('sim')) {
        throw new Error('Target seed harus database khusus simulasi dengan nama yang mengandung "sim".');
    }
    if (!process.env.SIMULATION_SEED_PASSWORD) {
        throw new Error('SIMULATION_SEED_PASSWORD wajib disetel; password tidak disimpan di source code.');
    }
};
const seedSimulationData = async () => {
    assertSimulationTarget();
    const client = await database_1.pool.connect();
    const dryRun = process.env.SIMULATION_SEED_DRY_RUN === 'true';
    try {
        await client.query('BEGIN');
        const seedMarker = await client.query(`SELECT 1 FROM audit_log
       WHERE nama_tabel = 'simulation_seed' AND record_id = 'SIMULATION_SEED_V1'
       LIMIT 1`);
        if (seedMarker.rows.length === 0) {
            for (const table of simulationTables) {
                const existingRows = await client.query(`SELECT 1 FROM ${table} LIMIT 1`);
                if (existingRows.rows.length > 0) {
                    throw new Error(`Seed ditolak: tabel ${table} sudah berisi data dan belum memiliki marker seed simulasi.`);
                }
            }
        }
        const otherPrograms = await client.query(`SELECT COUNT(*)::int AS count FROM program_studi WHERE kode_prodi <> 'SIM-EWS'`);
        if (otherPrograms.rows[0].count > 0) {
            throw new Error('Seed ditolak: database berisi program studi non-simulasi; gunakan database kosong khusus simulasi.');
        }
        const prodi = await firstRow(client, `INSERT INTO program_studi (kode_prodi, nama_prodi, fakultas)
       VALUES ('SIM-EWS', 'Program Studi Simulasi EWS', 'Data Simulasi')
       ON CONFLICT (kode_prodi) DO UPDATE
       SET nama_prodi = EXCLUDED.nama_prodi, fakultas = EXCLUDED.fakultas
       RETURNING prodi_id`);
        const oldSemester = await firstRow(client, `INSERT INTO semester (tahun_ajaran, jenis, tgl_mulai, tgl_selesai, is_aktif)
       VALUES ('2025/2026', 'GENAP', '2026-02-01', '2026-07-31', false)
       ON CONFLICT (tahun_ajaran, jenis) DO UPDATE
       SET tgl_mulai = EXCLUDED.tgl_mulai, tgl_selesai = EXCLUDED.tgl_selesai, is_aktif = false
       RETURNING semester_id`);
        const activeSemester = await firstRow(client, `INSERT INTO semester (tahun_ajaran, jenis, tgl_mulai, tgl_selesai, is_aktif)
       VALUES ('2026/2027', 'GANJIL', '2026-08-01', '2027-01-31', true)
       ON CONFLICT (tahun_ajaran, jenis) DO UPDATE
       SET tgl_mulai = EXCLUDED.tgl_mulai, tgl_selesai = EXCLUDED.tgl_selesai, is_aktif = true
       RETURNING semester_id`);
        const roleNames = ['MAHASISWA', 'DOSEN_WALI', 'DOSBING_TA', 'KAPRODI', 'KOORD_TA', 'ADMIN'];
        for (const roleName of roleNames) {
            await client.query('INSERT INTO roles (nama_role) VALUES ($1) ON CONFLICT (nama_role) DO NOTHING', [roleName]);
        }
        const roleRows = await client.query('SELECT role_id, nama_role FROM roles WHERE nama_role = ANY($1::varchar[])', [roleNames]);
        const roleIds = new Map(roleRows.rows.map((row) => [row.nama_role, row.role_id]));
        const demoDosen = [
            { nidn: 'SIM-DOS-001', nama: 'Dosen Simulasi Wali', username: 'demo.dosen' },
            { nidn: 'SIM-KAP-001', nama: 'Kaprodi Simulasi', username: 'demo.kaprodi' },
            { nidn: 'SIM-KOR-001', nama: 'Koordinator TA Simulasi', username: 'demo.koordta' },
        ];
        for (const dosen of demoDosen) {
            await client.query(`INSERT INTO dosen (nidn, nama, prodi_id, email, no_wa)
         VALUES ($1, $2, $3, $4, NULL)
         ON CONFLICT (nidn) DO UPDATE
         SET nama = EXCLUDED.nama, prodi_id = EXCLUDED.prodi_id, email = EXCLUDED.email`, [dosen.nidn, dosen.nama, prodi.prodi_id, `${dosen.username}@example.invalid`]);
        }
        for (const student of demoStudents) {
            await client.query(`INSERT INTO mahasiswa (nim, nama, prodi_id, tgl_masuk, status_aktif, no_wa, email)
         VALUES ($1, $2, $3, $4, true, NULL, $5)
         ON CONFLICT (nim) DO UPDATE
         SET nama = EXCLUDED.nama, prodi_id = EXCLUDED.prodi_id,
             tgl_masuk = EXCLUDED.tgl_masuk, status_aktif = true, email = EXCLUDED.email`, [student.nim, student.nama, prodi.prodi_id, student.tglMasuk, `${student.account.toLowerCase()}@example.invalid`]);
        }
        await client.query(`INSERT INTO mata_kuliah (kode_mk, nama_mk, sks) VALUES
         ('SIM-MK-01', 'Mata Kuliah Simulasi Analisis Data', 3),
         ('SIM-MK-02', 'Mata Kuliah Simulasi Sistem Informasi', 3)
       ON CONFLICT (kode_mk) DO UPDATE SET nama_mk = EXCLUDED.nama_mk, sks = EXCLUDED.sks`);
        const passwordHash = await bcryptjs_1.default.hash(process.env.SIMULATION_SEED_PASSWORD, 10);
        const demoUsers = [
            { username: 'demo.admin', nim: null, nidn: null, roles: ['ADMIN'] },
            { username: 'demo.kaprodi', nim: null, nidn: 'SIM-KAP-001', roles: ['KAPRODI'] },
            { username: 'demo.koordta', nim: null, nidn: 'SIM-KOR-001', roles: ['KOORD_TA'] },
            { username: 'demo.dosen', nim: null, nidn: 'SIM-DOS-001', roles: ['DOSEN_WALI', 'DOSBING_TA'] },
            ...demoStudents.map((student) => ({ username: student.account, nim: student.nim, nidn: null, roles: ['MAHASISWA'] })),
        ];
        const userIds = new Map();
        for (const user of demoUsers) {
            const saved = await firstRow(client, `INSERT INTO users (username, password_hash, nim, nidn, is_aktif)
         VALUES ($1, $2, $3, $4, true)
         ON CONFLICT (username) DO UPDATE
         SET password_hash = EXCLUDED.password_hash, nim = EXCLUDED.nim,
             nidn = EXCLUDED.nidn, is_aktif = true
         RETURNING user_id`, [user.username, passwordHash, user.nim, user.nidn]);
            userIds.set(user.username, saved.user_id);
            for (const roleName of user.roles) {
                const roleId = roleIds.get(roleName);
                if (!roleId)
                    throw new Error(`Role seed tidak ditemukan: ${roleName}`);
                await client.query('INSERT INTO user_roles (user_id, role_id) VALUES ($1, $2) ON CONFLICT DO NOTHING', [saved.user_id, roleId]);
            }
        }
        const advisorNidn = 'SIM-DOS-001';
        for (const student of demoStudents) {
            const kinds = student.nim === 'SIM202600003' ? ['DOSEN_WALI', 'DOSBING_TA'] : ['DOSEN_WALI'];
            for (const kind of kinds) {
                await client.query(`INSERT INTO relasi_bimbingan (nim, nidn, jenis, tgl_mulai)
           SELECT $1, $2, $3, $4
           WHERE NOT EXISTS (
             SELECT 1 FROM relasi_bimbingan
             WHERE nim = $1 AND nidn = $2 AND jenis = $3 AND tgl_selesai IS NULL
           )`, [student.nim, advisorNidn, kind, student.tglMasuk]);
            }
        }
        const taIds = new Map();
        for (const [index, student] of demoStudents.entries()) {
            const title = `SIMULASI EWS - ${student.nim}`;
            const existing = await client.query('SELECT ta_id FROM tugas_akhir WHERE nim = $1 AND judul = $2 ORDER BY ta_id LIMIT 1', [student.nim, title]);
            const ta = existing.rows[0] || await firstRow(client, `INSERT INTO tugas_akhir (nim, jenis, judul, semester_mulai_id, jml_perpanjangan, tgl_batas)
         VALUES ($1, 'TA', $2, $3, $4, CURRENT_DATE + INTERVAL '90 days')
         RETURNING ta_id`, [student.nim, title, activeSemester.semester_id, student.perpanjangan]);
            taIds.set(student.nim, ta.ta_id);
            const stageRows = [
                ['PROPOSAL', 'SELESAI', 180, 160],
                ['SEMPRO', 'SELESAI', 150, 130],
                ['BIMBINGAN', index === 3 ? 'SELESAI' : 'BERJALAN', 100, index === 3 ? 50 : null],
                ['SEMHAS', index === 3 ? 'BERJALAN' : 'TERTUNDA', 40, null],
            ];
            for (const [stage, stageStatus, startedDaysAgo, completedDaysAgo] of stageRows) {
                await client.query(`INSERT INTO ta_milestone (ta_id, tahap, tgl_mulai, tgl_selesai, status)
           VALUES ($1, $2, CURRENT_DATE - $3::int, CASE WHEN $5::int IS NULL THEN NULL ELSE CURRENT_DATE - $5::int END, $4)
           ON CONFLICT (ta_id, tahap) DO UPDATE
           SET tgl_mulai = EXCLUDED.tgl_mulai, tgl_selesai = EXCLUDED.tgl_selesai, status = EXCLUDED.status`, [ta.ta_id, stage, startedDaysAgo, stageStatus, completedDaysAgo]);
            }
            for (let meeting = 0; meeting < student.bimbingan; meeting += 1) {
                const daysAgo = student.hariSejakBimbingan + (student.bimbingan - meeting - 1) * 7;
                const topic = `Catatan bimbingan simulasi ${meeting + 1}`;
                await client.query(`INSERT INTO bimbingan_log (ta_id, nidn, tgl_bimbingan, topik, terverifikasi)
           SELECT $1, $2, $3, $4, true
           WHERE NOT EXISTS (
             SELECT 1 FROM bimbingan_log WHERE ta_id = $1 AND nidn = $2 AND topik = $4
           )`, [ta.ta_id, advisorNidn, dateDaysAgo(daysAgo), topic]);
            }
        }
        for (const config of configValues) {
            const configProdiId = config.global ? null : prodi.prodi_id;
            const existingActive = await client.query(`SELECT 1 FROM config_rule
         WHERE parameter = $1 AND prodi_id IS NOT DISTINCT FROM $2 AND is_aktif = true
         LIMIT 1`, [config.parameter, configProdiId]);
            if (existingActive.rows.length)
                continue;
            const version = await firstRow(client, `SELECT COALESCE(MAX(versi), 0) + 1 AS next_version
         FROM config_rule WHERE parameter = $1 AND prodi_id IS NOT DISTINCT FROM $2`, [config.parameter, configProdiId]);
            await client.query(`INSERT INTO config_rule (prodi_id, parameter, nilai, versi, is_aktif, diubah_oleh)
         VALUES ($1, $2, $3, $4, true, $5)`, [configProdiId, config.parameter, config.nilai, version.next_version, userIds.get('demo.admin')]);
        }
        const scans = new Map();
        for (const semester of [oldSemester, activeSemester]) {
            const existing = await client.query(`SELECT sr.scan_id
         FROM scan_run sr
         WHERE sr.semester_id = $1 AND sr.jenis = 'ULANG' AND sr.status = 'SELESAI'
           AND (SELECT COUNT(DISTINCT rs.nim)
                FROM risk_score rs
                WHERE rs.scan_id = sr.scan_id
                  AND rs.nim = ANY($2::varchar[])) = $3
         ORDER BY sr.scan_id DESC LIMIT 1`, [semester.semester_id, demoStudents.map((student) => student.nim), demoStudents.length]);
            const scan = existing.rows[0] || await firstRow(client, `INSERT INTO scan_run (semester_id, jenis, waktu_mulai, waktu_selesai, status, jml_mahasiswa)
         VALUES ($1, 'ULANG', NOW(), NOW(), 'SELESAI', $2)
         RETURNING scan_id`, [semester.semester_id, demoStudents.length]);
            scans.set(semester.semester_id, scan.scan_id);
        }
        const riskIds = new Map();
        const historicalTime = new Date(Date.now() - 180 * 24 * 60 * 60 * 1000);
        for (const [periodIndex, semester] of [oldSemester, activeSemester].entries()) {
            const scanId = scans.get(semester.semester_id);
            if (!scanId)
                throw new Error('Scan simulasi tidak berhasil disiapkan.');
            for (const [studentIndex, student] of demoStudents.entries()) {
                const snapshotTime = periodIndex === 0 ? historicalTime : new Date();
                await client.query(`INSERT INTO snapshot_mahasiswa (
             scan_id, nim, sks_lulus, ipk, jml_nilai_d, jml_nilai_e, skor_toefl,
             sisa_masa_studi, total_poin_sskm, jml_event_wajib_terlewat,
             status_ukt, memblokir_pendaftaran
           ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
           ON CONFLICT (scan_id, nim) DO UPDATE SET
             sks_lulus = EXCLUDED.sks_lulus, ipk = EXCLUDED.ipk,
             jml_nilai_d = EXCLUDED.jml_nilai_d, jml_nilai_e = EXCLUDED.jml_nilai_e,
             skor_toefl = EXCLUDED.skor_toefl, sisa_masa_studi = EXCLUDED.sisa_masa_studi,
             total_poin_sskm = EXCLUDED.total_poin_sskm,
             jml_event_wajib_terlewat = EXCLUDED.jml_event_wajib_terlewat,
             status_ukt = EXCLUDED.status_ukt, memblokir_pendaftaran = EXCLUDED.memblokir_pendaftaran`, [
                    scanId, student.nim, [130, 120, 110, 125][studentIndex], student.ipk,
                    studentIndex === 2 ? 2 : 0, student.nilaiE, student.toefl,
                    student.sisaStudi, student.poinSskm, student.eventTerlewat,
                    student.statusUkt, student.memblokir,
                ]);
                for (const attendance of student.attendance) {
                    await client.query(`INSERT INTO presensi_matkul (scan_id, nim, kode_mk, jml_pertemuan, jml_hadir)
             VALUES ($1, $2, $3, 14, $4)
             ON CONFLICT (scan_id, nim, kode_mk) DO UPDATE SET
               jml_pertemuan = EXCLUDED.jml_pertemuan, jml_hadir = EXCLUDED.jml_hadir`, [scanId, student.nim, attendance.kodeMk, attendance.hadir]);
                }
                await client.query(`INSERT INTO progres_praktikum (scan_id, nim, kode_praktikum, status_lulus, jml_penggunaan_lab)
           VALUES ($1, $2, 'SIM-LAB-01', $3, $4)
           ON CONFLICT (scan_id, nim, kode_praktikum) DO UPDATE SET
             status_lulus = EXCLUDED.status_lulus, jml_penggunaan_lab = EXCLUDED.jml_penggunaan_lab`, [scanId, student.nim, student.praktikumLulus, student.praktikumLulus ? 10 : 3]);
                const oldRisk = periodIndex === 0;
                const risk = student.currentRisk;
                const historicalStatus = oldRisk && studentIndex === 1 ? 'HIJAU' : risk.status;
                const historicalScore = oldRisk ? Math.max(0, risk.skorTotal - (studentIndex === 2 ? 8 : 5)) : risk.skorTotal;
                const insertedRisk = await firstRow(client, `INSERT INTO risk_score (
             scan_id, nim, skor_ta, skor_akademik, skor_nonakademik, skor_keuangan,
             skor_total, status, override_red, data_tidak_lengkap, detail_pemicu, tgl_hitung
           ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, false, $10, $11)
           ON CONFLICT (scan_id, nim) DO UPDATE SET
             skor_ta = EXCLUDED.skor_ta, skor_akademik = EXCLUDED.skor_akademik,
             skor_nonakademik = EXCLUDED.skor_nonakademik, skor_keuangan = EXCLUDED.skor_keuangan,
             skor_total = EXCLUDED.skor_total, status = EXCLUDED.status,
             override_red = EXCLUDED.override_red, data_tidak_lengkap = false,
             detail_pemicu = EXCLUDED.detail_pemicu, tgl_hitung = EXCLUDED.tgl_hitung
           RETURNING risk_id`, [
                    scanId, student.nim, risk.skorTa, risk.skorAkademik, risk.skorSskm, risk.skorKeuangan,
                    historicalScore, historicalStatus, oldRisk ? false : risk.overrideRed,
                    JSON.stringify(risk.detail), snapshotTime,
                ]);
                if (!oldRisk)
                    riskIds.set(student.nim, insertedRisk.risk_id);
            }
        }
        for (const student of demoStudents) {
            const riskId = riskIds.get(student.nim);
            if (!riskId)
                throw new Error(`Hasil risiko simulasi tidak ditemukan untuk ${student.nim}.`);
            const descriptions = student.currentRisk.status === 'HIJAU' ? [] : [
                `Simulasi: tinjau pemicu risiko mahasiswa ${student.nim}.`,
                `Simulasi: jadwalkan tindak lanjut akademik untuk ${student.nim}.`,
            ];
            for (const [index, description] of descriptions.entries()) {
                await client.query(`INSERT INTO action_plan (risk_id, sumber, deskripsi, status, tgl_target)
           SELECT $1, 'DOSEN', $2, $3, CURRENT_DATE + $4::int
           WHERE NOT EXISTS (
             SELECT 1 FROM action_plan WHERE risk_id = $1 AND deskripsi = $2
           )`, [riskId, description, index === 0 ? 'PROSES' : 'BELUM', index === 0 ? 7 : 14]);
            }
        }
        const adminId = userIds.get('demo.admin');
        const advisorId = userIds.get('demo.dosen');
        const kaprodiId = userIds.get('demo.kaprodi');
        const safeRiskId = riskIds.get('SIM202600001');
        const watchRiskId = riskIds.get('SIM202600002');
        const criticalRiskId = riskIds.get('SIM202600003');
        if (!adminId || !advisorId || !kaprodiId || !safeRiskId || !watchRiskId || !criticalRiskId) {
            throw new Error('Relasi akun atau hasil risiko demo tidak lengkap.');
        }
        await client.query(`INSERT INTO counseling_log (risk_id, nidn, tgl_konseling, catatan, tindak_lanjut)
       SELECT $1, $2, CURRENT_DATE - 7, $3, $4
       WHERE NOT EXISTS (
         SELECT 1 FROM counseling_log WHERE risk_id = $1 AND nidn = $2 AND catatan = $3
       )`, [safeRiskId, advisorNidn, 'Catatan konseling data simulasi.', 'Tindak lanjut simulasi sudah dijadwalkan.']);
        const notifications = [
            {
                riskId: safeRiskId,
                userId: userIds.get('SIM202600001'),
                type: 'PERIODIK',
                message: 'Notifikasi simulasi: hasil pemindaian risiko terbaru tersedia.',
                response: null,
                daysAgo: 1,
            },
            {
                riskId: watchRiskId,
                userId: advisorId,
                type: 'ESKALASI_DOSEN_WALI',
                message: 'Eskalasi simulasi Level 1 untuk mahasiswa SIM202600002.',
                response: 'BELUM',
                daysAgo: 20,
            },
            {
                riskId: criticalRiskId,
                userId: kaprodiId,
                type: 'ESKALASI_KAPRODI',
                message: 'Eskalasi simulasi Level 2 untuk mahasiswa SIM202600003.',
                response: 'BELUM',
                daysAgo: 18,
            },
        ];
        for (const notification of notifications) {
            await client.query(`INSERT INTO notifikasi (
           risk_id, penerima_user_id, jenis, kanal, isi_pesan, status_kirim,
           jml_percobaan, waktu_kirim, status_respons
         )
         SELECT $1, $2, $3, 'DASHBOARD', $4, 'TERKIRIM', 1,
                NOW() - ($5 || ' days')::interval, $6
         WHERE NOT EXISTS (
           SELECT 1 FROM notifikasi WHERE risk_id = $1 AND penerima_user_id = $2 AND isi_pesan = $4
         )`, [notification.riskId, notification.userId, notification.type, notification.message, notification.daysAgo, notification.response]);
        }
        await client.query(`INSERT INTO audit_log (user_id, aksi, nama_tabel, record_id, data_baru)
       SELECT $1, 'SIMULATION_SEED', 'simulation_seed', 'SIMULATION_SEED_V1', $2::jsonb
       WHERE NOT EXISTS (
         SELECT 1 FROM audit_log
         WHERE nama_tabel = 'simulation_seed' AND record_id = 'SIMULATION_SEED_V1'
       )`, [adminId, JSON.stringify({ program: 'SIM-EWS', seededStudents: demoStudents.length })]);
        await client.query('REFRESH MATERIALIZED VIEW mv_tren_ktw_prodi');
        await client.query('REFRESH MATERIALIZED VIEW mv_bottleneck_milestone');
        if (dryRun) {
            await client.query('ROLLBACK');
        }
        else {
            await client.query('COMMIT');
        }
        return {
            dryRun,
            program: 'SIM-EWS',
            students: demoStudents.length,
            accounts: demoUsers.length,
            seededBaseTables: simulationTables.length,
            loginAccounts: demoUsers.map((user) => user.username),
        };
    }
    catch (error) {
        await client.query('ROLLBACK');
        throw error;
    }
    finally {
        client.release();
    }
};
exports.seedSimulationData = seedSimulationData;
if (require.main === module) {
    (0, exports.seedSimulationData)()
        .then((result) => {
        console.log(JSON.stringify(result, null, 2));
    })
        .catch((error) => {
        console.error('Seed simulasi gagal:', error.message);
        process.exitCode = 1;
    })
        .finally(() => database_1.pool.end());
}
