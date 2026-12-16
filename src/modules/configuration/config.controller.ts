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
      let rules: Array<{ parameter: string; nilai: number }> = [];
      if (Array.isArray(req.body)) {
        rules = req.body;
      } else if (Array.isArray(req.body?.rules)) {
        rules = req.body.rules;
      } else if (req.body && typeof req.body === 'object') {
        rules = Object.entries(req.body)
          .filter(([, val]) => val !== undefined && val !== null && !Number.isNaN(Number(val)))
          .map(([parameter, val]) => ({ parameter, nilai: Number(val) }));
      }
      const updated = await ConfigService.updateRules(rules, req.user!.userId);
      sendSuccess(res, updated, 'Konfigurasi EWS berhasil disimpan');
    } catch (error) {
      next(error);
    }
  }
}
