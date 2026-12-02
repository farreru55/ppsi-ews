"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ScanController = void 0;
const risk_service_1 = require("../risk/risk.service");
const response_util_1 = require("../../utils/response.util");
class ScanController {
    static async triggerScan(req, res, next) {
        try {
            const result = await risk_service_1.RiskService.runScan('MANUAL', req.user?.userId);
            (0, response_util_1.sendSuccess)(res, result, 'Pemindaian risiko manual berhasil dijalankan');
        }
        catch (error) {
            next(error);
        }
    }
}
exports.ScanController = ScanController;
