import { pool, query } from '../config/database';
import { logger } from '../utils/logger.util';

const tables = [
  'program_studi',
  'semester',
  'mahasiswa',
  'dosen',
  'relasi_bimbingan',
  'mata_kuliah',
  'tugas_akhir',
  'ta_milestone',
  'bimbingan_log',
  'scan_run',
  'presensi_matkul',
  'progres_praktikum',
  'users',
  'user_roles',
  'roles',
  'risk_score',
  'snapshot_mahasiswa',
  'action_plan',
  'counseling_log',
  'notifikasi',
  'config_rule',
  'audit_log',
];

export const verifyDatabaseData = async () => {
  const counts: Record<string, number> = {};
  for (const table of tables) {
    const result = await query(`SELECT COUNT(*)::int AS count FROM ${table}`);
    counts[table] = result.rows[0].count;
  }

  logger.info('Pemeriksaan database selesai; skrip ini tidak mengubah data.');
  for (const [table, count] of Object.entries(counts)) {
    logger.info(`${table}: ${count}`);
  }

  return counts;
};

if (require.main === module) {
  verifyDatabaseData()
    .catch((error) => {
      logger.error('Pemeriksaan data database gagal:', error);
      process.exitCode = 1;
    })
    .finally(() => pool.end());
}
