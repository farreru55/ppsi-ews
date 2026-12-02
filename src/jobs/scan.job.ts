import cron from 'node-cron';
import { query } from '../config/database';
import { RiskService } from '../modules/risk/risk.service';
import { logger } from '../utils/logger.util';

const scheduleParameters = ['SCAN_HARI', 'SCAN_JAM', 'SCAN_MENIT'];
const scheduleBounds: Record<string, { min: number; max: number }> = {
  SCAN_HARI: { min: 0, max: 6 },
  SCAN_JAM: { min: 0, max: 23 },
  SCAN_MENIT: { min: 0, max: 59 },
};

let scanTask: ReturnType<typeof cron.schedule> | null = null;
let activeExpression: string | null = null;

const runScheduledScan = async () => {
  logger.info('[CRON] Menjalankan pemindaian terjadwal EWS...');
  try {
    const result = await RiskService.runBatchScan('ULANG');
    logger.info(`[CRON] Pemindaian selesai. Terpindai: ${result.jmlMahasiswa} mahasiswa.`);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    logger.error('[CRON] Gagal menjalankan pemindaian terjadwal:', message);
  }
};

export const rescheduleScanJob = async () => {
  const result = await query(
    `SELECT DISTINCT ON (parameter) parameter, nilai
     FROM config_rule
     WHERE is_aktif = true AND prodi_id IS NULL AND parameter = ANY($1::varchar[])
     ORDER BY parameter, versi DESC`,
    [scheduleParameters],
  );
  const values = new Map(result.rows.map((row) => [row.parameter, Number(row.nilai)]));
  const missing = scheduleParameters.filter((parameter) => !values.has(parameter));

  if (missing.length) {
    scanTask?.stop();
    scanTask = null;
    activeExpression = null;
    logger.warn(`[CRON] Pemindaian otomatis belum aktif; konfigurasi belum lengkap: ${missing.join(', ')}.`);
    return false;
  }

  for (const parameter of scheduleParameters) {
    const value = values.get(parameter);
    const bounds = scheduleBounds[parameter];
    if (value == null || !Number.isInteger(value) || value < bounds.min || value > bounds.max) {
      throw new Error(`Nilai ${parameter} harus berupa bilangan bulat ${bounds.min}-${bounds.max}.`);
    }
  }

  const expression = `${values.get('SCAN_MENIT')} ${values.get('SCAN_JAM')} * * ${values.get('SCAN_HARI')}`;
  if (!cron.validate(expression)) {
    throw new Error(`Jadwal scan otomatis tidak valid: ${expression}`);
  }
  if (scanTask && activeExpression === expression) return true;

  scanTask?.stop();
  scanTask = cron.schedule(expression, runScheduledScan);
  activeExpression = expression;
  logger.info(`[CRON] Jadwal pemindaian otomatis diperbarui: ${expression} (waktu server).`);
  return true;
};

export const initScanJob = () => {
  void rescheduleScanJob().catch((error) => {
    const message = error instanceof Error ? error.message : String(error);
    logger.error('[CRON] Gagal memuat jadwal pemindaian otomatis:', message);
  });
};
