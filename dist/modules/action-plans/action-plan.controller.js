"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ActionPlanController = void 0;
const action_plan_service_1 = require("./action-plan.service");
const response_util_1 = require("../../utils/response.util");
class ActionPlanController {
    static async updateStatus(req, res, next) {
        try {
            const planId = parseInt(req.params.id, 10);
            const { status } = req.body;
            const updated = await action_plan_service_1.ActionPlanService.updateActionPlanStatus(planId, status, req.user?.userId);
            (0, response_util_1.sendSuccess)(res, updated, 'Status action plan berhasil diperbarui');
        }
        catch (error) {
            next(error);
        }
    }
}
exports.ActionPlanController = ActionPlanController;
