import { Request, Response, NextFunction } from 'express';
import { ActionPlanService } from './action-plan.service';
import { sendSuccess } from '../../utils/response.util';

export class ActionPlanController {
  static async updateStatus(req: Request, res: Response, next: NextFunction) {
    try {
      const planId = parseInt(req.params.id as string, 10);
      const { status } = req.body;
      const updated = await ActionPlanService.updateActionPlanStatus(planId, status, req.user?.userId);
      sendSuccess(res, updated, 'Status action plan berhasil diperbarui');
    } catch (error) {
      next(error);
    }
  }
}
