import { Request, Response, NextFunction } from 'express';
import { EscalationService } from './escalation.service';
import { sendSuccess } from '../../utils/response.util';

export class EscalationController {
  static async getEscalations(_req: Request, res: Response, next: NextFunction) {
    try {
      const data = await EscalationService.getEscalations();
      sendSuccess(res, data, 'Daftar eskalasi berhasil diambil');
    } catch (error) {
      next(error);
    }
  }

  static async updateEscalation(req: Request, res: Response, next: NextFunction) {
    try {
      const escId = parseInt(req.params.id as string, 10);
      const { statusRespons, catatanTindakLanjut } = req.body;
      const updated = await EscalationService.updateEscalationStatus(
        escId,
        statusRespons || 'DIRESPONS',
        req.user?.userId,
        catatanTindakLanjut
      );
      sendSuccess(res, updated, 'Status eskalasi berhasil diperbarui');
    } catch (error) {
      next(error);
    }
  }
}
