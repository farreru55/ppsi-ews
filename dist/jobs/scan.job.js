"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.initScanJob = exports.rescheduleScanJob = void 0;
const node_cron_1 = __importDefault(require("node-cron"));
const database_1 = require("../config/database");
const risk_service_1 = require("../modules/risk/risk.service");
const logger_util_1 = require("../utils/logger.util");
const scheduleParameters = ['SCAN_HARI', 'SCAN_JAM', 'SCAN_MENIT'];
const scheduleBounds = {
    SCAN_HARI: { min: 0, max: 6 },
    SCAN_JAM: { min: 0, max: 23 },
    SCAN_MENIT: { min: 0, max: 59 },
};
let scanTask = null;
let activeExpression = null;
const runScheduledScan = async () => {
    logger_util_1.logger.info('[CRON] Menjalankan pemindaian terjadwal EWS...');
    try {
        const result = await risk_service_1.RiskService.runBatchScan('ULANG');
        logger_util_1.logger.info(`[CRON] Pemindaian selesai. Terpindai: ${result.jmlMahasiswa} mahasiswa.`);
    }
    catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        logger_util_1.logger.error('[CRON] Gagal menjalankan pemindaian terjadwal:', message);
    }
};
const rescheduleScanJob = async () => {
    const result = await (0, database_1.query)(`SELECT DISTINCT ON (parameter) parameter, nilai
     FROM config_rule
     WHERE is_aktif = true AND prodi_id IS NULL AND parameter = ANY($1::varchar[])
     ORDER BY parameter, versi DESC`, [scheduleParameters]);
    const values = new Map(result.rows.map((row) => [row.parameter, Number(row.nilai)]));
    const missing = scheduleParameters.filter((parameter) => !values.has(parameter));
    if (missing.length) {
        scanTask?.stop();
        scanTask = null;
        activeExpression = null;
        logger_util_1.logger.warn(`[CRON] Pemindaian otomatis belum aktif; konfigurasi belum lengkap: ${missing.join(', ')}.`);
        return false;
    }
    for (const parameter of scheduleParameters) {
        const value = values.get(parameter);
        const bounds = scheduleBounds[parameter];
        if (value == null || !Number.isInteger(value) || value < bounds.min || value > bounds.max) {
            throw new Error(`Nilai ${parameter} harus berupa bilangan bulat ${bounds.min}-${bounds.max}.`);
        }
    }
    const expression = `${values.get('SCAN_MENIT')} ${values.get('SCAN_JAM')} * * ${values.get('SCAN_HARI')}`;
    if (!node_cron_1.default.validate(expression)) {
        throw new Error(`Jadwal scan otomatis tidak valid: ${expression}`);
    }
    if (scanTask && activeExpression === expression)
        return true;
    scanTask?.stop();
    scanTask = node_cron_1.default.schedule(expression, runScheduledScan);
    activeExpression = expression;
    logger_util_1.logger.info(`[CRON] Jadwal pemindaian otomatis diperbarui: ${expression} (waktu server).`);
    return true;
};
exports.rescheduleScanJob = rescheduleScanJob;
const initScanJob = () => {
    void (0, exports.rescheduleScanJob)().catch((error) => {
        const message = error instanceof Error ? error.message : String(error);
        logger_util_1.logger.error('[CRON] Gagal memuat jadwal pemindaian otomatis:', message);
    });
};
exports.initScanJob = initScanJob;
