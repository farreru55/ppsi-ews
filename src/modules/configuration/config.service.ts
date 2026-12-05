import { query } from '../../config/database';
import { recordAuditLog } from '../../utils/logger.util';

export class ConfigService {
  static async getActiveRules(_prodiId?: number | null) {
    const res = await query(`SELECT parameter, nilai, updated_at FROM config_rule ORDER BY config_id ASC`);
    return res.rows;
  }

  static async updateRules(
    rules: Array<{ parameter: string; nilai: number }>,
    userId: number,
    _prodiId?: number | null
  ) {
    for (const r of rules) {
      await query(
        `INSERT INTO config_rule (parameter, nilai, updated_at)
         VALUES ($1, $2, NOW())
         ON CONFLICT (parameter) DO UPDATE SET nilai = EXCLUDED.nilai, updated_at = NOW()`,
        [r.parameter, r.nilai]
      );
    }

    await recordAuditLog({
      userId,
      username: 'SEKRETARIS_PIMPINAN',
      kategori: 'Konfigurasi',
      aktivitas: `Konfigurasi parameter EWS diperbarui (${rules.length} parameter)`,
      kanal: 'Panel Sekretaris Pimpinan',
      status: 'Tercatat',
      badgeType: 'success',
    });

    return this.getActiveRules();
  }
}
