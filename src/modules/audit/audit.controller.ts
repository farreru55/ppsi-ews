import { Request, Response, NextFunction } from 'express';
import { AuditService } from './audit.service';
import { sendSuccess } from '../../utils/response.util';

export class AuditController {
  static async getAuditLogs(req: Request, res: Response, next: NextFunction) {
    try {
      const limit = parseInt((req.query.limit as string) || '50', 10);
      const offset = parseInt((req.query.offset as string) || '0', 10);
      const result = await AuditService.getAuditLogs(limit, offset);
      sendSuccess(res, result.data, 'Audit log berhasil diambil', 200, {
        page: 1,
        limit,
        total: result.total,
        totalPages: 1,
      });
    } catch (error) {
      next(error);
    }
  }

  static async getSystemHealth(_req: Request, res: Response, next: NextFunction) {
    try {
      const health = await AuditService.getSystemHealth();
      sendSuccess(res, health, 'Status kesehatan layanan berhasil diambil');
    } catch (error) {
      next(error);
    }
  }
}
