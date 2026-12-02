import { Request, Response, NextFunction } from 'express';
import { NotificationService } from './notification.service';
import { sendSuccess } from '../../utils/response.util';

export class NotificationController {
  static async getMine(req: Request, res: Response, next: NextFunction) {
    try {
      const page = Math.max(1, parseInt((req.query.page as string) || '1', 10));
      const limit = Math.min(100, Math.max(1, parseInt((req.query.limit as string) || '50', 10)));
      const userId = req.user!.userId;
      const data = await NotificationService.getNotificationLogs(userId, limit, (page - 1) * limit);
      sendSuccess(res, data, 'Notifikasi pengguna berhasil diambil');
    } catch (error) {
      next(error);
    }
  }
}
