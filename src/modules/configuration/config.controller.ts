import { Request, Response, NextFunction } from 'express';
import { ConfigService } from './config.service';
import { sendSuccess } from '../../utils/response.util';

export class ConfigController {
  static async getConfig(req: Request, res: Response, next: NextFunction) {
    try {
      const rules = await ConfigService.getActiveRules();
      sendSuccess(res, rules, 'Konfigurasi EWS berhasil diambil');
    } catch (error) {
      next(error);
    }
  }

  static async updateConfig(req: Request, res: Response, next: NextFunction) {
    try {
      const rules = Array.isArray(req.body) ? req.body : req.body.rules || [];
      const updated = await ConfigService.updateRules(rules, req.user!.userId);
      sendSuccess(res, updated, 'Konfigurasi EWS berhasil disimpan');
    } catch (error) {
      next(error);
    }
  }
}
