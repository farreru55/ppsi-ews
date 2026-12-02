"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.logger = exports.recordAuditLog = void 0;
const database_1 = require("../config/database");
const recordAuditLog = async (entry) => {
    try {
        const kategori = entry.kategori || (entry.namaTabel === 'config_rule' ? 'Konfigurasi' : entry.aksi?.includes('SCAN') ? 'Pemindaian' : 'Sistem');
        const aktivitas = entry.aktivitas || `${entry.aksi || 'AKTIVITAS'}${entry.recordId ? ` #${entry.recordId}` : ''}`;
        const username = entry.username || 'Sistem';
        const kanal = entry.kanal || username;
        const status = entry.status || 'Berhasil';
        const badgeType = entry.badgeType || 'success';
        await (0, database_1.query)(`INSERT INTO audit_log (user_id, username, kategori, aktivitas, kanal, status, badge_type, waktu)
       VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())`, [
            entry.userId || null,
            username,
            kategori,
            aktivitas,
            kanal,
            status,
            badgeType,
        ]);
    }
    catch (error) {
        console.error('Failed to write audit log:', error);
    }
};
exports.recordAuditLog = recordAuditLog;
exports.logger = {
    info: (msg, ...args) => console.log(`[INFO] ${new Date().toISOString()} - ${msg}`, ...args),
    warn: (msg, ...args) => console.warn(`[WARN] ${new Date().toISOString()} - ${msg}`, ...args),
    error: (msg, ...args) => console.error(`[ERROR] ${new Date().toISOString()} - ${msg}`, ...args),
};
