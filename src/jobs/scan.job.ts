import cron from 'node-cron';
import { RiskService } from '../modules/risk/risk.service';
import { logger } from '../utils/logger.util';

export const initScanJob = () => {
  // Pemindaian otomatis setiap hari pukul 02:00 WIB
  cron.schedule('0 2 * * *', async () => {
    try {
      logger.info('Menjalankan background job pemindaian risiko...');
      await RiskService.runScan('TENGAH');
    } catch (error) {
      logger.error('Gagal menjalankan background job pemindaian:', error);
    }
  });
};
