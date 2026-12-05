"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuditService = void 0;
const database_1 = require("../../config/database");
class AuditService {
    static async getAuditLogs(limit = 50, offset = 0) {
        const res = await (0, database_1.query)(`SELECT audit_id, username, kategori, aktivitas, kanal, status, badge_type, waktu
       FROM audit_log
       ORDER BY waktu DESC
       LIMIT $1 OFFSET $2`, [limit, offset]);
        const rows = res.rows.map((a) => ({
            id: `AUD-${a.audit_id}`,
            waktu: new Date(a.waktu).toLocaleString('id-ID', {
                day: '2-digit',
                month: 'short',
                hour: '2-digit',
                minute: '2-digit',
            }),
            kategori: a.kategori,
            aktivitas: a.aktivitas,
            kanal: a.kanal || a.username || 'Sistem',
            status: a.status,
            badgeType: a.badge_type || 'success',
        }));
        return { data: rows, total: rows.length };
    }
}
exports.AuditService = AuditService;
