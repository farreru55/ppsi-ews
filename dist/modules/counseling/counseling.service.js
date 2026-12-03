"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CounselingService = void 0;
const database_1 = require("../../config/database");
const logger_util_1 = require("../../utils/logger.util");
class CounselingService {
    static async createCounseling(nim, nidn, data, userId) {
        const res = await (0, database_1.query)(`INSERT INTO counseling_log (nim, nidn, tanggal, target, kendala, rekomendasi)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING konseling_id, nim, nidn, tanggal, target, kendala, rekomendasi, created_at`, [nim, nidn, data.tglKonseling, data.target || null, data.catatan, data.tindakLanjut]);
        const mhsRes = await (0, database_1.query)(`SELECT nama FROM mahasiswa WHERE nim = $1`, [nim]);
        const nama = mhsRes.rows[0]?.nama || nim;
        await (0, logger_util_1.recordAuditLog)({
            userId,
            kategori: 'Konseling',
            aktivitas: `Dosen mencatat sesi konseling untuk ${nama} (${nim})`,
            status: 'Tercatat',
            badgeType: 'success',
        });
        const row = res.rows[0];
        return {
            id: `CNS-${row.konseling_id}`,
            nim: row.nim,
            nama,
            tanggal: row.tanggal ? new Date(row.tanggal).toISOString().slice(0, 10) : data.tglKonseling,
            target: row.target ? new Date(row.target).toISOString().slice(0, 10) : data.target || '-',
            kendala: row.kendala,
            rekomendasi: row.rekomendasi,
        };
    }
    static async getCounselingLogs(nim, nidn) {
        const filters = [];
        const params = [];
        if (nim) {
            params.push(nim);
            filters.push(`c.nim = $${params.length}`);
        }
        if (nidn) {
            params.push(nidn);
            filters.push(`c.nidn = $${params.length}`);
        }
        const where = filters.length > 0 ? `WHERE ${filters.join(' AND ')}` : '';
        const limit = nim ? '' : 'LIMIT 50';
        const res = await (0, database_1.query)(`SELECT c.konseling_id, c.nim, c.nidn, m.nama, c.tanggal, c.target, c.kendala, c.rekomendasi
       FROM counseling_log c JOIN mahasiswa m ON c.nim = m.nim
       ${where}
       ORDER BY c.created_at DESC
       ${limit}`, params);
        return res.rows.map((r) => ({
            id: `CNS-${r.konseling_id}`,
            nim: r.nim,
            nidn: r.nidn,
            nama: r.nama,
            tanggal: r.tanggal ? new Date(r.tanggal).toISOString().slice(0, 10) : '-',
            target: r.target ? new Date(r.target).toISOString().slice(0, 10) : '-',
            kendala: r.kendala,
            rekomendasi: r.rekomendasi,
        }));
    }
}
exports.CounselingService = CounselingService;
