import { query } from '../../config/database';

const quarterRanges: Record<number, [number, number]> = {
  1: [1, 3],
  2: [4, 6],
  3: [7, 9],
  4: [10, 12],
};

export class DoswalService {
  static async getCounselingReport(nidn: string, year: number, quarter: number) {
    const months = quarterRanges[quarter];
    if (!months) {
      const error: any = new Error('Triwulan harus bernilai 1 sampai 4');
      error.statusCode = 400;
      throw error;
    }

    const startDate = `${year}-${String(months[0]).padStart(2, '0')}-01`;
    const endMonth = months[1] + 1;
    const endDate = endMonth === 13 ? `${year + 1}-01-01` : `${year}-${String(endMonth).padStart(2, '0')}-01`;
    const [advisees, distribution, counseling, dosen] = await Promise.all([
      query(
        `SELECT COUNT(DISTINCT rb.nim)::int AS total
         FROM relasi_bimbingan rb
         JOIN mahasiswa m ON m.nim = rb.nim AND m.status_aktif = TRUE
         WHERE rb.nidn = $1 AND rb.jenis = 'DOSEN_WALI' AND rb.is_aktif = TRUE`,
        [nidn]
      ),
      query(
        `SELECT COALESCE(r.status, 'HIJAU') AS status, COUNT(*)::int AS total
         FROM relasi_bimbingan rb
         JOIN mahasiswa m ON m.nim = rb.nim AND m.status_aktif = TRUE
         LEFT JOIN LATERAL (
           SELECT status FROM risk_score WHERE nim = m.nim ORDER BY tgl_hitung DESC LIMIT 1
         ) r ON TRUE
         WHERE rb.nidn = $1 AND rb.jenis = 'DOSEN_WALI' AND rb.is_aktif = TRUE
         GROUP BY COALESCE(r.status, 'HIJAU')`,
        [nidn]
      ),
      query(
        `SELECT TO_CHAR(c.tanggal, 'YYYY-MM-DD') AS tanggal,
                m.nim, m.nama AS nama_mahasiswa, m.angkatan,
                COALESCE(r.status, 'HIJAU') AS status_risiko,
                c.kendala, c.rekomendasi,
                TO_CHAR(c.target, 'YYYY-MM-DD') AS target
         FROM counseling_log c
         JOIN mahasiswa m ON m.nim = c.nim
         JOIN relasi_bimbingan rb
           ON rb.nim = c.nim AND rb.nidn = c.nidn
          AND rb.jenis = 'DOSEN_WALI' AND rb.is_aktif = TRUE
         LEFT JOIN LATERAL (
           SELECT status FROM risk_score WHERE nim = m.nim ORDER BY tgl_hitung DESC LIMIT 1
         ) r ON TRUE
         WHERE c.nidn = $1 AND c.jenis_konseling = 'AKADEMIK'
           AND c.tanggal >= $2::date AND c.tanggal < $3::date
         ORDER BY c.tanggal DESC, m.nama`,
        [nidn, startDate, endDate]
      ),
      query(`SELECT nama FROM dosen WHERE nidn = $1`, [nidn]),
    ]);

    return {
      tahun: year,
      triwulan: quarter,
      periode: `${months[0]}-${months[1]}/${year}`,
      namaDosenWali: dosen.rows[0]?.nama || nidn,
      totalMahasiswaPerwalianAktif: Number(advisees.rows[0]?.total || 0),
      totalDikonseling: new Set(counseling.rows.map((row: any) => row.nim)).size,
      distribusiStatusRisiko: distribution.rows.reduce((result: Record<string, number>, row: any) => {
        result[row.status] = Number(row.total);
        return result;
      }, { HIJAU: 0, KUNING: 0, MERAH: 0 }),
      riwayat: counseling.rows,
    };
  }
}
