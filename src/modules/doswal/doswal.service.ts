import { query } from '../../config/database';

const quarterRanges: Record<number, [number, number]> = {
  1: [1, 3],
  2: [4, 6],
  3: [7, 9],
  4: [10, 12],
};

const quarterLabels: Record<number, string> = {
  1: 'Januari - Maret',
  2: 'April - Juni',
  3: 'Juli - September',
  4: 'Oktober - Desember',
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

    const [advisees, distribution, counseling, dosen, atRiskRes, kaprodiRes] = await Promise.all([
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
      query(
        `SELECT d.nidn, d.nama, d.prodi_id, p.nama_prodi, p.fakultas
         FROM dosen d
         LEFT JOIN program_studi p ON p.prodi_id = d.prodi_id
         WHERE d.nidn = $1`,
        [nidn]
      ),
      query(
        `SELECT m.nim, m.nama, m.angkatan, m.ipk, m.skor_toefl AS toefl,
                m.presensi_terendah AS presensi, m.poin_sskm AS sskm,
                m.status_ukt AS "statusUkt", m.memblokir_pendaftaran AS "memblokirPendaftaran",
                COALESCE(
                  (SELECT GREATEST(0, (CURRENT_DATE - MAX(bl.tgl_bimbingan))::int)
                   FROM bimbingan_log bl
                   WHERE bl.ta_id = ta.ta_id),
                  ta.hari_tanpa_bimbingan,
                  0
                ) AS "hariTanpaBimbingan",
                COALESCE(r.skor_total, 0) AS skor,
                COALESCE(r.status, 'HIJAU') AS status,
                COALESCE(r.pemicu_utama, 'Terpantau aman') AS "pemicuUtama"
         FROM relasi_bimbingan rb
         JOIN mahasiswa m ON m.nim = rb.nim AND m.status_aktif = TRUE
         LEFT JOIN tugas_akhir ta ON ta.nim = m.nim
         LEFT JOIN LATERAL (
           SELECT skor_total, status, pemicu_utama
           FROM risk_score WHERE nim = m.nim ORDER BY tgl_hitung DESC LIMIT 1
         ) r ON TRUE
         WHERE rb.nidn = $1 AND rb.jenis = 'DOSEN_WALI' AND rb.is_aktif = TRUE
           AND COALESCE(r.status, 'HIJAU') IN ('MERAH', 'KUNING')
         ORDER BY CASE COALESCE(r.status, 'HIJAU') WHEN 'MERAH' THEN 0 ELSE 1 END,
                  COALESCE(r.skor_total, 0) DESC,
                  m.nama ASC`,
        [nidn]
      ),
      query(
        `SELECT d.nama, d.nidn
         FROM dosen d
         JOIN users u ON u.nidn = d.nidn
         JOIN user_roles ur ON ur.user_id = u.user_id
         JOIN roles r ON r.role_id = ur.role_id
         WHERE r.nama_role = 'KAPRODI'
         LIMIT 1`
      ),
    ]);

    const counseledNims = new Set(counseling.rows.map((row: any) => row.nim));
    const mahasiswaBerisiko = atRiskRes.rows.map((row: any) => ({
      ...row,
      skor: Math.round(Number(row.skor || 0)),
      sudahDikonselingPeriodeIni: counseledNims.has(row.nim),
    }));
    const belumDikonselingBerisiko = mahasiswaBerisiko.filter(
      (item: any) => !item.sudahDikonselingPeriodeIni
    ).length;

    const dosenRow = dosen.rows[0];
    const kaprodiRow = kaprodiRes.rows[0];

    return {
      tahun: year,
      triwulan: quarter,
      periode: `${months[0]}-${months[1]}/${year}`,
      periodeLabel: `${quarterLabels[quarter]} ${year}`,
      nidn,
      namaDosenWali: dosenRow?.nama || nidn,
      prodi: dosenRow?.nama_prodi || 'S1 Sistem Informasi',
      fakultas: dosenRow?.fakultas || 'Fakultas Teknologi dan Informatika',
      namaKaprodi: kaprodiRow?.nama || 'Ketua Program Studi',
      nidnKaprodi: kaprodiRow?.nidn || '',
      totalMahasiswaPerwalianAktif: Number(advisees.rows[0]?.total || 0),
      totalDikonseling: counseledNims.size,
      totalSesiKonseling: counseling.rows.length,
      belumDikonselingBerisiko,
      distribusiStatusRisiko: distribution.rows.reduce((result: Record<string, number>, row: any) => {
        result[row.status] = Number(row.total);
        return result;
      }, { HIJAU: 0, KUNING: 0, MERAH: 0 }),
      mahasiswaBerisiko,
      riwayat: counseling.rows,
    };
  }
}
