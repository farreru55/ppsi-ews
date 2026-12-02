"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.initScanJob = void 0;
const node_cron_1 = __importDefault(require("node-cron"));
const risk_service_1 = require("../modules/risk/risk.service");
const logger_util_1 = require("../utils/logger.util");
const initScanJob = () => {
    // Pemindaian otomatis setiap hari pukul 02:00 WIB
    node_cron_1.default.schedule('0 2 * * *', async () => {
        try {
            logger_util_1.logger.info('Menjalankan background job pemindaian risiko...');
            await risk_service_1.RiskService.runScan('TENGAH');
        }
        catch (error) {
            logger_util_1.logger.error('Gagal menjalankan background job pemindaian:', error);
        }
    });
};
exports.initScanJob = initScanJob;
