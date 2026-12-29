"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.EscalationController = void 0;
const escalation_service_1 = require("./escalation.service");
const response_util_1 = require("../../utils/response.util");
class EscalationController {
    static async getEscalations(_req, res, next) {
        try {
            const data = await escalation_service_1.EscalationService.getEscalations();
            (0, response_util_1.sendSuccess)(res, data, 'Daftar eskalasi berhasil diambil');
        }
        catch (error) {
            next(error);
        }
    }
    static async updateEscalation(req, res, next) {
        try {
            const escId = parseInt(req.params.id, 10);
            const { statusRespons, catatanTindakLanjut } = req.body;
            const targetStatus = statusRespons || 'DIRESPONS';
            const cleanedNote = typeof catatanTindakLanjut === 'string' ? catatanTindakLanjut.trim() : '';
            if (targetStatus === 'DIRESPONS' && !cleanedNote) {
                (0, response_util_1.sendError)(res, 'Catatan keputusan tindak lanjut wajib diisi', 400, 'VALIDATION_ERROR');
                return;
            }
            const updated = await escalation_service_1.EscalationService.updateEscalationStatus(escId, targetStatus, req.user?.userId, cleanedNote);
            (0, response_util_1.sendSuccess)(res, updated, 'Status eskalasi berhasil diperbarui');
        }
        catch (error) {
            next(error);
        }
    }
}
exports.EscalationController = EscalationController;
