"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.EscalationService = void 0;
const database_1 = require("../../config/database");
const logger_util_1 = require("../../utils/logger.util");
class EscalationService {
    /**
     * Menjalankan evaluasi eskalasi otomatis memakai parameter N dan M dari database.
     * Eskalasi disimpan di tabel `notifikasi` dengan jenis 'ESKALASI_DOSEN_WALI' atau 'ESKALASI_KAPRODI'.
     */
    static async evaluateEscalations() {
        // 1. Ambil config N dan M
        const configRes = await (0, database_1.query)(`SELECT parameter, nilai
       FROM config_rule
       WHERE parameter IN ('N_HARI', 'M_HARI')
         AND is_aktif = true AND prodi_id IS NULL`);
        const config = new Map();
        for (const r of configRes.rows) {
            config.set(r.parameter, parseFloat(r.nilai));
        }
        const missing = ['N_HARI', 'M_HARI'].filter((parameter) => !config.has(parameter));
        if (missing.length) {
            const error = new Error(`Konfigurasi eskalasi global belum tersedia: ${missing.join(', ')}`);
            error.statusCode = 503;
            error.code = 'ESCALATION_CONFIG_INCOMPLETE';
            throw error;
        }
        const nHari = config.get('N_HARI');
        const mHari = config.get('M_HARI');
        const createdEscalations = [];
        // 2. Evaluasi Level 1: Mahasiswa Kuning/Merah yang tgl_hitung >= N hari lalu dan belum ada eskalasi Level 1
        const level1Candidates = await (0, database_1.query)(`SELECT rs.risk_id, rs.nim, rs.status, rs.tgl_hitung, rb.nidn as nidn_doswal,
              u.user_id as penerima_user_id
       FROM risk_score rs
       JOIN relasi_bimbingan rb ON rs.nim = rb.nim AND rb.jenis = 'DOSEN_WALI' AND (rb.tgl_selesai IS NULL OR rb.tgl_selesai >= CURRENT_DATE)
       JOIN users u ON u.nidn = rb.nidn
       WHERE rs.status IN ('KUNING', 'MERAH')
         AND rs.tgl_hitung <= (NOW() - ($1 || ' days')::INTERVAL)
         AND NOT EXISTS (
           SELECT 1 FROM notifikasi n WHERE n.risk_id = rs.risk_id AND n.jenis = 'ESKALASI_DOSEN_WALI'
         )
         AND NOT EXISTS (
           SELECT 1 FROM counseling_log cl WHERE cl.risk_id = rs.risk_id
         )`, [nHari]);
        for (const row of level1Candidates.rows) {
            const ins = await (0, database_1.query)(`INSERT INTO notifikasi (risk_id, penerima_user_id, jenis, kanal, isi_pesan, status_kirim)
         VALUES ($1, $2, 'ESKALASI_DOSEN_WALI', 'DASHBOARD', $3, 'TERKIRIM')
         RETURNING notif_id, risk_id, jenis, penerima_user_id, waktu_kirim, status_kirim`, [
                row.risk_id,
                row.penerima_user_id,
                `Eskalasi Level 1: Mahasiswa ${row.nim} berstatus ${row.status} selama >= ${nHari} hari tanpa counseling.`,
            ]);
            createdEscalations.push({ ...ins.rows[0], tingkat: 'DOSEN_WALI', nim: row.nim });
        }
        // 3. Evaluasi Level 2: Eskalasi Dosen Wali yang belum ada counseling >= M hari, teruskan ke Kaprodi
        const level2Candidates = await (0, database_1.query)(`SELECT n.notif_id, n.risk_id, rs.nim, u_kaprodi.user_id as penerima_user_id
       FROM notifikasi n
       JOIN risk_score rs ON n.risk_id = rs.risk_id
       JOIN mahasiswa m ON rs.nim = m.nim
       JOIN users u_kaprodi ON u_kaprodi.nidn IS NOT NULL
       JOIN user_roles ur ON u_kaprodi.user_id = ur.user_id
       JOIN roles r ON ur.role_id = r.role_id AND r.nama_role = 'KAPRODI'
       JOIN dosen d_kaprodi ON u_kaprodi.nidn = d_kaprodi.nidn AND d_kaprodi.prodi_id = m.prodi_id
       WHERE n.jenis = 'ESKALASI_DOSEN_WALI'
         AND n.waktu_kirim <= (NOW() - ($1 || ' days')::INTERVAL)
         AND NOT EXISTS (
           SELECT 1 FROM notifikasi n2 WHERE n2.risk_id = n.risk_id AND n2.jenis = 'ESKALASI_KAPRODI'
         )
         AND NOT EXISTS (
           SELECT 1 FROM counseling_log cl WHERE cl.risk_id = n.risk_id
         )`, [mHari]);
        for (const row of level2Candidates.rows) {
            const ins = await (0, database_1.query)(`INSERT INTO notifikasi (risk_id, penerima_user_id, jenis, kanal, isi_pesan, status_kirim)
         VALUES ($1, $2, 'ESKALASI_KAPRODI', 'DASHBOARD', $3, 'TERKIRIM')
         RETURNING notif_id, risk_id, jenis, penerima_user_id, waktu_kirim, status_kirim`, [
                row.risk_id,
                row.penerima_user_id,
                `Eskalasi Level 2 ke Kaprodi: Mahasiswa ${row.nim} belum ditangani dosen wali selama >= ${mHari} hari.`,
            ]);
            createdEscalations.push({ ...ins.rows[0], tingkat: 'KAPRODI', nim: row.nim });
        }
        return createdEscalations;
    }
    static async getEscalations(filters) {
        const limit = filters.limit || 50;
        const offset = filters.offset || 0;
        let whereClauses = ['1=1'];
        const params = [];
        // Filter berdasarkan jenis eskalasi
        if (filters.tingkat) {
            const jenisMap = {
                DOSEN_WALI: 'ESKALASI_DOSEN_WALI',
                KAPRODI: 'ESKALASI_KAPRODI',
            };
            params.push(jenisMap[filters.tingkat] || filters.tingkat);
            whereClauses.push(`n.jenis = $${params.length}`);
        }
        else {
            // Default: tampilkan semua jenis eskalasi
            whereClauses.push(`n.jenis IN ('ESKALASI_DOSEN_WALI', 'ESKALASI_KAPRODI')`);
        }
        if (filters.prodiId) {
            params.push(filters.prodiId);
            whereClauses.push(`m.prodi_id = $${params.length}`);
        }
        if (filters.nidn) {
            params.push(filters.nidn);
            whereClauses.push(`u.nidn = $${params.length}`);
        }
        if (filters.statusRespons) {
            params.push(filters.statusRespons);
            whereClauses.push(`n.status_respons = $${params.length}`);
        }
        const whereStr = whereClauses.join(' AND ');
        params.push(limit, offset);
        const sql = `
      SELECT
        n.notif_id as esc_id,
        n.risk_id,
        n.jenis,
        CASE n.jenis
          WHEN 'ESKALASI_DOSEN_WALI' THEN 'DOSEN_WALI'
          WHEN 'ESKALASI_KAPRODI' THEN 'KAPRODI'
          ELSE n.jenis
        END as tingkat,
        u.nidn as nidn_tujuan,
        d.nama as nama_dosen_tujuan,
        n.waktu_kirim as waktu_eskalasi,
        n.status_respons,
        n.waktu_respons,
        n.isi_pesan as keterangan,
        rs.nim,
        m.nama as nama,
        EXTRACT(YEAR FROM m.tgl_masuk)::int as angkatan,
        p.nama_prodi,
        rs.skor_total,
        rs.status as status_risiko,
        rs.detail_pemicu,
        EXTRACT(DAY FROM (NOW() - n.waktu_kirim))::int as hari_eskalasi
      FROM notifikasi n
      JOIN users u ON n.penerima_user_id = u.user_id
      LEFT JOIN dosen d ON u.nidn = d.nidn
      JOIN risk_score rs ON n.risk_id = rs.risk_id
      JOIN mahasiswa m ON rs.nim = m.nim
      JOIN program_studi p ON m.prodi_id = p.prodi_id
      WHERE ${whereStr}
      ORDER BY n.waktu_kirim DESC
      LIMIT $${params.length - 1} OFFSET $${params.length}
    `;
        const res = await (0, database_1.query)(sql, params);
        return res.rows;
    }
    static async updateEscalationStatus(escId, statusRespons, userId, catatanTindakLanjut, scope) {
        const params = [statusRespons, escId];
        let scopeSql = '';
        if (scope?.nidn) {
            params.push(scope.nidn);
            scopeSql += ` AND EXISTS (
        SELECT 1 FROM users recipient
        WHERE recipient.user_id = n.penerima_user_id AND recipient.nidn = $${params.length}
      )`;
        }
        if (scope?.prodiId) {
            params.push(scope.prodiId);
            scopeSql += ` AND EXISTS (
        SELECT 1 FROM risk_score rs
        JOIN mahasiswa m ON m.nim = rs.nim
        WHERE rs.risk_id = n.risk_id AND m.prodi_id = $${params.length}
      )`;
        }
        const res = await (0, database_1.query)(`UPDATE notifikasi n
       SET status_respons = $1, waktu_respons = NOW()
       WHERE n.notif_id = $2
         AND n.jenis IN ('ESKALASI_DOSEN_WALI', 'ESKALASI_KAPRODI')
         ${scopeSql}
       RETURNING notif_id as esc_id, risk_id, jenis as tingkat, penerima_user_id, status_respons, waktu_respons`, params);
        if (res.rows.length === 0) {
            const error = new Error('Eskalasi tidak ditemukan');
            error.statusCode = 404;
            throw error;
        }
        const updated = res.rows[0];
        await (0, logger_util_1.recordAuditLog)({
            userId,
            aksi: 'UPDATE_ESCALATION_STATUS',
            namaTabel: 'notifikasi',
            recordId: String(escId),
            dataBaru: { ...updated, catatanTindakLanjut },
        });
        return updated;
    }
}
exports.EscalationService = EscalationService;
