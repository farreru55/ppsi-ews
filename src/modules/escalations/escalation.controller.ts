import { Request, Response, NextFunction } from 'express';
import { EscalationService } from './escalation.service';
import { sendSuccess, sendError } from '../../utils/response.util';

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
      const targetStatus = statusRespons || 'DIRESPONS';
      const cleanedNote = typeof catatanTindakLanjut === 'string' ? catatanTindakLanjut.trim() : '';

      if (targetStatus === 'DIRESPONS' && !cleanedNote) {
        sendError(res, 'Catatan keputusan tindak lanjut wajib diisi', 400, 'VALIDATION_ERROR');
        return;
      }

      const updated = await EscalationService.updateEscalationStatus(
        escId,
        targetStatus,
        req.user?.userId,
        cleanedNote
      );
      sendSuccess(res, updated, 'Status eskalasi berhasil diperbarui');
    } catch (error) {
      next(error);
    }
  }
}
