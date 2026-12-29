"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.EscalationService = void 0;
const database_1 = require("../../config/database");
const logger_util_1 = require("../../utils/logger.util");
class EscalationService {
    static async getEscalations() {
        const res = await (0, database_1.query)(`SELECT e.esc_id as id, e.nim, m.nama, e.hari, e.pemicu, e.keterangan,
              e.ditindaklanjuti, e.catatan_kaprodi as "catatanKaprodi",
              COALESCE(r.status, 'HIJAU') as "statusRisiko"
       FROM escalations e
       JOIN mahasiswa m ON e.nim = m.nim
       LEFT JOIN LATERAL (
         SELECT status FROM risk_score WHERE nim = m.nim ORDER BY tgl_hitung DESC LIMIT 1
       ) r ON TRUE
       WHERE e.ditindaklanjuti = TRUE OR COALESCE(r.status, 'HIJAU') IN ('MERAH', 'KUNING')
       ORDER BY e.ditindaklanjuti ASC, e.hari DESC`);
        return res.rows;
    }
    static async updateEscalationStatus(escId, statusRespons, userId, catatanTindakLanjut) {
        const ditindaklanjuti = statusRespons === 'DIRESPONS';
        const res = await (0, database_1.query)(`UPDATE escalations
       SET ditindaklanjuti = $1,
           catatan_kaprodi = COALESCE($2, catatan_kaprodi),
           updated_at = NOW()
       WHERE esc_id = $3
       RETURNING esc_id as id, nim, ditindaklanjuti, catatan_kaprodi as "catatanKaprodi"`, [ditindaklanjuti, catatanTindakLanjut || '', escId]);
        if (res.rows.length === 0) {
            const error = new Error('Eskalasi tidak ditemukan');
            error.statusCode = 404;
            throw error;
        }
        await (0, logger_util_1.recordAuditLog)({
            userId,
            kategori: 'Eskalasi',
            aktivitas: `Kaprodi menindaklanjuti eskalasi #${escId} (NIM ${res.rows[0].nim})`,
            status: 'Ditindaklanjuti',
            badgeType: 'success',
        });
        return res.rows[0];
    }
    static async evaluateEscalations() {
        return [];
    }
}
exports.EscalationService = EscalationService;
