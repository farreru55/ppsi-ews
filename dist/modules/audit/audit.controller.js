"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuditController = void 0;
const audit_service_1 = require("./audit.service");
const response_util_1 = require("../../utils/response.util");
class AuditController {
    static async getAuditLogs(req, res, next) {
        try {
            const limit = parseInt(req.query.limit || '50', 10);
            const offset = parseInt(req.query.offset || '0', 10);
            const result = await audit_service_1.AuditService.getAuditLogs(limit, offset);
            (0, response_util_1.sendSuccess)(res, result.data, 'Audit log berhasil diambil', 200, {
                page: 1,
                limit,
                total: result.total,
                totalPages: 1,
            });
        }
        catch (error) {
            next(error);
        }
    }
}
exports.AuditController = AuditController;
