"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ConfigController = void 0;
const config_service_1 = require("./config.service");
const response_util_1 = require("../../utils/response.util");
class ConfigController {
    static async getConfig(req, res, next) {
        try {
            const rules = await config_service_1.ConfigService.getActiveRules();
            (0, response_util_1.sendSuccess)(res, rules, 'Konfigurasi EWS berhasil diambil');
        }
        catch (error) {
            next(error);
        }
    }
    static async updateConfig(req, res, next) {
        try {
            let rules = [];
            if (Array.isArray(req.body)) {
                rules = req.body;
            }
            else if (Array.isArray(req.body?.rules)) {
                rules = req.body.rules;
            }
            else if (req.body && typeof req.body === 'object') {
                rules = Object.entries(req.body)
                    .filter(([, val]) => val !== undefined && val !== null && !Number.isNaN(Number(val)))
                    .map(([parameter, val]) => ({ parameter, nilai: Number(val) }));
            }
            const updated = await config_service_1.ConfigService.updateRules(rules, req.user.userId);
            (0, response_util_1.sendSuccess)(res, updated, 'Konfigurasi EWS berhasil disimpan');
        }
        catch (error) {
            next(error);
        }
    }
}
exports.ConfigController = ConfigController;
