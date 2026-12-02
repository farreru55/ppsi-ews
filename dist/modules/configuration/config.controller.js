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
            const rules = Array.isArray(req.body) ? req.body : req.body.rules || [];
            const updated = await config_service_1.ConfigService.updateRules(rules, req.user.userId);
            (0, response_util_1.sendSuccess)(res, updated, 'Konfigurasi EWS berhasil disimpan');
        }
        catch (error) {
            next(error);
        }
    }
}
exports.ConfigController = ConfigController;
