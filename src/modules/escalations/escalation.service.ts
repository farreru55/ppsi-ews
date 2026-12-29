import { query } from '../../config/database';
import { recordAuditLog } from '../../utils/logger.util';

export class EscalationService {
  static async getEscalations() {
    const res = await query(
      `SELECT e.esc_id as id, e.nim, m.nama, e.hari, e.pemicu, e.keterangan,
              e.ditindaklanjuti, e.catatan_kaprodi as "catatanKaprodi",
              COALESCE(r.status, 'HIJAU') as "statusRisiko"
       FROM escalations e
       JOIN mahasiswa m ON e.nim = m.nim
       LEFT JOIN LATERAL (
         SELECT status FROM risk_score WHERE nim = m.nim ORDER BY tgl_hitung DESC LIMIT 1
       ) r ON TRUE
       WHERE e.ditindaklanjuti = TRUE OR COALESCE(r.status, 'HIJAU') IN ('MERAH', 'KUNING')
       ORDER BY e.ditindaklanjuti ASC, e.hari DESC`
    );
    return res.rows;
  }

  static async updateEscalationStatus(
    escId: number,
    statusRespons: 'DIRESPONS' | 'BELUM',
    userId?: number,
    catatanTindakLanjut?: string
  ) {
    const ditindaklanjuti = statusRespons === 'DIRESPONS';
    const res = await query(
      `UPDATE escalations
       SET ditindaklanjuti = $1,
           catatan_kaprodi = COALESCE($2, catatan_kaprodi),
           updated_at = NOW()
       WHERE esc_id = $3
       RETURNING esc_id as id, nim, ditindaklanjuti, catatan_kaprodi as "catatanKaprodi"`,
      [ditindaklanjuti, catatanTindakLanjut || '', escId]
    );

    if (res.rows.length === 0) {
      const error: any = new Error('Eskalasi tidak ditemukan');
      error.statusCode = 404;
      throw error;
    }

    await recordAuditLog({
      userId,
      kategori: 'Eskalasi',
      aktivitas: `Kaprodi menindaklanjuti eskalasi #${escId} (NIM ${res.rows[0].nim})`,
      status: 'Ditindaklanjuti',
      badgeType: 'success',
    });

    return res.rows[0];
  }

  static async evaluateEscalations() {
    return [];
  }
}
