import { query } from '../../config/database';
import { recordAuditLog } from '../../utils/logger.util';

export class CounselingService {
  static async createCounseling(
    nim: string,
    nidn: string,
    data: { tglKonseling: string; target?: string; catatan: string; tindakLanjut: string },
    userId?: number,
    jenisKonseling: 'AKADEMIK' | 'TA' = 'AKADEMIK'
  ) {
    const res = await query(
      `INSERT INTO counseling_log (nim, nidn, tanggal, target, kendala, rekomendasi, jenis_konseling)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING konseling_id, nim, nidn, TO_CHAR(tanggal, 'YYYY-MM-DD') AS tanggal,
                 TO_CHAR(target, 'YYYY-MM-DD') AS target, kendala, rekomendasi, jenis_konseling, created_at`,
      [nim, nidn, data.tglKonseling, data.target || null, data.catatan, data.tindakLanjut, jenisKonseling]
    );

    const mhsRes = await query(`SELECT nama FROM mahasiswa WHERE nim = $1`, [nim]);
    const nama = mhsRes.rows[0]?.nama || nim;

    await recordAuditLog({
      userId,
      kategori: 'Konseling',
      aktivitas: `Dosen mencatat sesi konseling ${jenisKonseling} untuk ${nama} (${nim})`,
      status: 'Tercatat',
      badgeType: 'success',
    });

    const row = res.rows[0];
    return {
      id: `CNS-${row.konseling_id}`,
      nim: row.nim,
      nama,
      tanggal: row.tanggal || data.tglKonseling,
      target: row.target || data.target || '-',
      kendala: row.kendala,
      rekomendasi: row.rekomendasi,
    };
  }

  static async getCounselingLogs(nim?: string, nidn?: string, jenisKonseling?: 'AKADEMIK' | 'TA') {
    const filters: string[] = [];
    const params: string[] = [];

    if (nim) {
      params.push(nim);
      filters.push(`c.nim = $${params.length}`);
    }
    if (nidn) {
      params.push(nidn);
      filters.push(`c.nidn = $${params.length}`);
    }
    if (jenisKonseling) {
      params.push(jenisKonseling);
      filters.push(`c.jenis_konseling = $${params.length}`);
    }

    const where = filters.length > 0 ? `WHERE ${filters.join(' AND ')}` : '';
    const limit = nim ? '' : 'LIMIT 50';
    const res = await query(
      `SELECT c.konseling_id, c.nim, c.nidn, m.nama,
              TO_CHAR(c.tanggal, 'YYYY-MM-DD') AS tanggal,
              TO_CHAR(c.target, 'YYYY-MM-DD') AS target,
              c.kendala, c.rekomendasi, c.jenis_konseling
       FROM counseling_log c JOIN mahasiswa m ON c.nim = m.nim
       ${where}
       ORDER BY c.created_at DESC
       ${limit}`,
      params
    );
    return res.rows.map((r: any) => ({
      id: `CNS-${r.konseling_id}`,
      nim: r.nim,
      nidn: r.nidn,
      nama: r.nama,
      tanggal: r.tanggal || '-',
      target: r.target || '-',
      kendala: r.kendala,
      rekomendasi: r.rekomendasi,
      jenisKonseling: r.jenis_konseling,
    }));
  }
}
