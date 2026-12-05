"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ConfigService = void 0;
const database_1 = require("../../config/database");
const logger_util_1 = require("../../utils/logger.util");
class ConfigService {
    static async getActiveRules(_prodiId) {
        const res = await (0, database_1.query)(`SELECT parameter, nilai, updated_at FROM config_rule ORDER BY config_id ASC`);
        return res.rows;
    }
    static async updateRules(rules, userId, _prodiId) {
        for (const r of rules) {
            await (0, database_1.query)(`INSERT INTO config_rule (parameter, nilai, updated_at)
         VALUES ($1, $2, NOW())
         ON CONFLICT (parameter) DO UPDATE SET nilai = EXCLUDED.nilai, updated_at = NOW()`, [r.parameter, r.nilai]);
        }
        await (0, logger_util_1.recordAuditLog)({
            userId,
            username: 'SEKRETARIS_PIMPINAN',
            kategori: 'Konfigurasi',
            aktivitas: `Konfigurasi parameter EWS diperbarui (${rules.length} parameter)`,
            kanal: 'Panel Sekretaris Pimpinan',
            status: 'Tercatat',
            badgeType: 'success',
        });
        return this.getActiveRules();
    }
}
exports.ConfigService = ConfigService;
