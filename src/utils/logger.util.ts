import { query } from '../config/database';

export interface AuditLogEntry {
  userId?: number | null;
  username?: string;
  kategori?: string;
  aktivitas?: string;
  kanal?: string;
  status?: string;
  badgeType?: 'success' | 'warning' | 'danger';
  // Kompatibilitas dengan pemanggil lama
  aksi?: string;
  namaTabel?: string;
  recordId?: string;
  dataLama?: any;
  dataBaru?: any;
  ipAddress?: string;
}

export const recordAuditLog = async (entry: AuditLogEntry): Promise<void> => {
  try {
    const kategori = entry.kategori || (entry.namaTabel === 'config_rule' ? 'Konfigurasi' : entry.aksi?.includes('SCAN') ? 'Pemindaian' : 'Sistem');
    const aktivitas = entry.aktivitas || `${entry.aksi || 'AKTIVITAS'}${entry.recordId ? ` #${entry.recordId}` : ''}`;
    const username = entry.username || 'Sistem';
    const kanal = entry.kanal || username;
    const status = entry.status || 'Berhasil';
    const badgeType = entry.badgeType || 'success';

    await query(
      `INSERT INTO audit_log (user_id, username, kategori, aktivitas, kanal, status, badge_type, waktu)
       VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())`,
      [
        entry.userId || null,
        username,
        kategori,
        aktivitas,
        kanal,
        status,
        badgeType,
      ]
    );
  } catch (error) {
    console.error('Failed to write audit log:', error);
  }
};

export const logger = {
  info: (msg: string, ...args: any[]) => console.log(`[INFO] ${new Date().toISOString()} - ${msg}`, ...args),
  warn: (msg: string, ...args: any[]) => console.warn(`[WARN] ${new Date().toISOString()} - ${msg}`, ...args),
  error: (msg: string, ...args: any[]) => console.error(`[ERROR] ${new Date().toISOString()} - ${msg}`, ...args),
};
