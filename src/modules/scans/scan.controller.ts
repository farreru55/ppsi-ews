import { Request, Response, NextFunction } from 'express';
import { RiskService } from '../risk/risk.service';
import { sendSuccess } from '../../utils/response.util';

export class ScanController {
  static async triggerScan(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await RiskService.runScan('MANUAL', req.user?.userId);
      sendSuccess(res, result, 'Pemindaian risiko manual berhasil dijalankan');
    } catch (error) {
      next(error);
    }
  }
}
