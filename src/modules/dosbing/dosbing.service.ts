import { PoolClient } from 'pg';
import { query, withTransaction } from '../../config/database';
import { RiskService } from '../risk/risk.service';
import { KartuBimbinganData } from '../../utils/pdf-report.util';

export class DosbingService {
  static async getAdvisees(nidn: string) {
    const result = await query(
      `SELECT m.nim, m.nama, m.angkatan, m.semester, m.ipk, m.skor_toefl AS toefl,
              m.memblokir_pendaftaran AS "memblokirPendaftaran",
              ta.ta_id, ta.judul,
              ta.bimbingan_terverifikasi, ta.bimbingan_minimal,
              COALESCE(
                (SELECT GREATEST(0, (CURRENT_DATE - MAX(bl.tgl_bimbingan))::int)
                 FROM bimbingan_log bl
                 WHERE bl.ta_id = ta.ta_id),
                ta.hari_tanpa_bimbingan,
                0
              ) AS hari_tanpa_bimbingan,
              active_milestone.tahap AS tahap_milestone,
              COALESCE(r.skor_total, 0) AS risk_score,
              COALESCE(r.status, 'HIJAU') AS status_risiko,
              COALESCE(r.pemicu_utama, 'Terpantau aman') AS pemicu_utama,
              m.presensi_terendah AS presensi, m.ket_nilai_e AS "nilaiE",
              m.status_ukt AS "statusUkt", m.poin_sskm AS sskm
       FROM relasi_bimbingan rb
       JOIN mahasiswa m ON m.nim = rb.nim AND m.status_aktif = TRUE
       JOIN tugas_akhir ta ON ta.nim = m.nim
       LEFT JOIN ta_milestone active_milestone ON active_milestone.ta_id = ta.ta_id AND active_milestone.status = 'AKTIF'
       LEFT JOIN LATERAL (
         SELECT skor_total, status, pemicu_utama
         FROM risk_score WHERE nim = m.nim ORDER BY tgl_hitung DESC LIMIT 1
       ) r ON TRUE
       WHERE rb.nidn = $1 AND rb.jenis = 'DOSBING_TA' AND rb.is_aktif = TRUE
       ORDER BY CASE COALESCE(r.status, 'HIJAU') WHEN 'MERAH' THEN 0 WHEN 'KUNING' THEN 1 ELSE 2 END,
                COALESCE(r.skor_total, 0) DESC,
                m.nama`,
      [nidn]
    );
    return result.rows.map((row: any) => ({
      ...row,
      risk_score: Math.round(Number(row.risk_score || 0)),
      skor: Math.round(Number(row.risk_score || 0)),
      status: row.status_risiko,
      pemicuUtama: row.pemicu_utama,
      hariTanpaBimbingan: row.hari_tanpa_bimbingan,
      initials: row.nama.split(' ').filter(Boolean).slice(0, 2).map((part: string) => part[0].toUpperCase()).join(''),
    }));
  }

  static async getAdviseeBimbinganHistory(nidn: string) {
    const result = await query(
      `SELECT bl.bimbingan_id, ta.nim, m.nama AS nama_mahasiswa, m.angkatan,
              TO_CHAR(bl.tgl_bimbingan, 'YYYY-MM-DD') AS tgl_bimbingan,
              TO_CHAR(bl.jam_mulai, 'HH24:MI') AS jam_mulai,
              TO_CHAR(bl.jam_selesai, 'HH24:MI') AS jam_selesai,
              bl.topik, bl.catatan, bl.milestone_diperbarui, bl.tahap_milestone,
              bl.nidn, d.nama AS nama_dosen, bl.created_at
       FROM bimbingan_log bl
       JOIN tugas_akhir ta ON ta.ta_id = bl.ta_id
       JOIN mahasiswa m ON m.nim = ta.nim
       JOIN relasi_bimbingan rb
         ON rb.nim = ta.nim AND rb.nidn = $1
        AND rb.jenis = 'DOSBING_TA' AND rb.is_aktif = TRUE
       LEFT JOIN dosen d ON d.nidn = bl.nidn
       WHERE bl.nidn = $1
       ORDER BY bl.tgl_bimbingan DESC, bl.jam_mulai DESC NULLS LAST, bl.created_at DESC, bl.bimbingan_id DESC`,
      [nidn]
    );
    return result.rows;
  }

  static async getBimbinganHistory(nim: string, nidn: string) {
    const result = await query(
      `SELECT bl.bimbingan_id,
              TO_CHAR(bl.tgl_bimbingan, 'YYYY-MM-DD') AS tgl_bimbingan,
              TO_CHAR(bl.jam_mulai, 'HH24:MI') AS jam_mulai,
              TO_CHAR(bl.jam_selesai, 'HH24:MI') AS jam_selesai,
              bl.topik, bl.catatan,
              bl.milestone_diperbarui, bl.tahap_milestone, bl.created_at
       FROM bimbingan_log bl
       JOIN tugas_akhir ta ON ta.ta_id = bl.ta_id
       JOIN relasi_bimbingan rb
         ON rb.nim = ta.nim AND rb.nidn = bl.nidn
        AND rb.jenis = 'DOSBING_TA' AND rb.is_aktif = TRUE
       WHERE ta.nim = $1 AND bl.nidn = $2
       ORDER BY bl.tgl_bimbingan DESC, bl.jam_mulai DESC NULLS LAST, bl.bimbingan_id DESC`,
      [nim, nidn]
    );
    return result.rows.map((row: any) => ({
      id: row.bimbingan_id,
      tgl_bimbingan: row.tgl_bimbingan || null,
      jam_mulai: row.jam_mulai || null,
      jam_selesai: row.jam_selesai || null,
      topik: row.topik,
      catatan: row.catatan,
      milestone_diperbarui: row.milestone_diperbarui,
      tahap_milestone: row.tahap_milestone,
      created_at: row.created_at,
    }));
  }

  static async getKartuBimbinganData(nim: string, nidn?: string): Promise<KartuBimbinganData> {
    const studentRes = await query(
      `SELECT m.nim, m.nama, m.angkatan, m.semester, p.nama_prodi,
              ta.ta_id, ta.judul, ta.bimbingan_terverifikasi, ta.bimbingan_minimal,
              active_ms.tahap AS tahap_aktif,
              d.nidn AS nidn_dosbing, d.nama AS nama_dosbing
       FROM mahasiswa m
       JOIN program_studi p ON p.prodi_id = m.prodi_id
       LEFT JOIN tugas_akhir ta ON ta.nim = m.nim
       LEFT JOIN ta_milestone active_ms ON active_ms.ta_id = ta.ta_id AND active_ms.status = 'AKTIF'
       LEFT JOIN relasi_bimbingan rb
         ON rb.nim = m.nim AND rb.jenis = 'DOSBING_TA' AND rb.is_aktif = TRUE
         ${nidn ? 'AND rb.nidn = $2' : ''}
       LEFT JOIN dosen d ON d.nidn = rb.nidn
       WHERE m.nim = $1
       LIMIT 1`,
      nidn ? [nim, nidn] : [nim]
    );

    if (studentRes.rows.length === 0) {
      const error: any = new Error('Data mahasiswa tidak ditemukan');
      error.statusCode = 404;
      throw error;
    }

    const row = studentRes.rows[0];
    let sessions: KartuBimbinganData['sessions'] = [];

    if (row.ta_id) {
      const sessionRes = await query(
        `SELECT TO_CHAR(bl.tgl_bimbingan, 'YYYY-MM-DD') AS tgl_bimbingan,
                TO_CHAR(bl.jam_mulai, 'HH24:MI') AS jam_mulai,
                TO_CHAR(bl.jam_selesai, 'HH24:MI') AS jam_selesai,
                bl.topik, bl.catatan, bl.milestone_diperbarui, bl.tahap_milestone
         FROM bimbingan_log bl
         WHERE bl.ta_id = $1
         ORDER BY bl.tgl_bimbingan ASC, bl.jam_mulai ASC NULLS LAST, bl.bimbingan_id ASC`,
        [row.ta_id]
      );
      sessions = sessionRes.rows;
    }

    return {
      nim: row.nim,
      nama: row.nama,
      prodi: row.nama_prodi || '-',
      angkatan: row.angkatan,
      semester: row.semester,
      judulTa: row.judul || 'Belum ada judul Tugas Akhir',
      namaDosbing: row.nama_dosbing || 'Belum ditetapkan',
      nidnDosbing: row.nidn_dosbing || '-',
      bimbinganTerverifikasi: Number(row.bimbingan_terverifikasi ?? sessions.length),
      bimbinganMinimal: Number(row.bimbingan_minimal ?? 8),
      tahapAktif: row.tahap_aktif || 'Proposal',
      sessions,
    };
  }

  static async getIntegratedReportData(nidn: string) {
    const [dosenRes, advisees, counselingRes] = await Promise.all([
      query(
        `SELECT d.nidn, d.nama, p.nama_prodi, p.fakultas
         FROM dosen d
         JOIN program_studi p ON p.prodi_id = d.prodi_id
         WHERE d.nidn = $1`,
        [nidn]
      ),
      this.getAdvisees(nidn),
      query(
        `SELECT TO_CHAR(c.tanggal, 'YYYY-MM-DD') AS tanggal,
                TO_CHAR(c.target, 'YYYY-MM-DD') AS target,
                c.nim, m.nama AS nama_mahasiswa,
                c.kendala, c.rekomendasi
         FROM counseling_log c
         JOIN mahasiswa m ON m.nim = c.nim
         JOIN relasi_bimbingan rb
           ON rb.nim = c.nim AND rb.nidn = c.nidn
          AND rb.jenis = 'DOSBING_TA' AND rb.is_aktif = TRUE
         WHERE c.nidn = $1 AND c.jenis_konseling = 'TA'
         ORDER BY c.tanggal DESC, c.konseling_id DESC
         LIMIT 30`,
        [nidn]
      ),
    ]);

    const dosen = dosenRes.rows[0] || {
      nidn,
      nama: nidn,
      nama_prodi: 'S1 Sistem Informasi',
      fakultas: 'Fakultas Teknologi dan Informatika',
    };

    const kartuBimbinganList: KartuBimbinganData[] = [];
    for (const student of advisees) {
      const kartu = await this.getKartuBimbinganData(student.nim, nidn);
      kartuBimbinganList.push(kartu);
    }

    const totalSessions = kartuBimbinganList.reduce((sum, item) => sum + item.sessions.length, 0);
    const memenuhiMinimal = advisees.filter(
      (s: any) => Number(s.bimbingan_terverifikasi || 0) >= Number(s.bimbingan_minimal || 8)
    ).length;
    const macetCount = advisees.filter((s: any) => Number(s.hari_tanpa_bimbingan || 0) > 30).length;
    const distribusi = advisees.reduce(
      (acc: Record<string, number>, s: any) => {
        const key = s.status_risiko || 'HIJAU';
        acc[key] = (acc[key] || 0) + 1;
        return acc;
      },
      { HIJAU: 0, KUNING: 0, MERAH: 0 }
    );

    return {
      dosen,
      summary: {
        totalMahasiswa: advisees.length,
        totalSesiTercatat: totalSessions,
        memenuhiMinimal,
        macetBimbingan: macetCount,
        distribusi,
      },
      advisees,
      counselingTa: counselingRes.rows,
      kartuBimbinganList,
    };
  }

  static async createBimbingan(
    nidn: string,
    userId: number,
    username: string,
    data: {
      nim: string;
      tgl_bimbingan: string;
      jam_mulai?: string;
      jam_selesai?: string;
      topik: string;
      catatan?: string;
      tahap_milestone?: string;
    }
  ) {
    const created = await withTransaction(async (client: PoolClient) => {
      const ta = await client.query(
        `SELECT ta.ta_id, m.nama
         FROM tugas_akhir ta
         JOIN mahasiswa m ON m.nim = ta.nim AND m.status_aktif = TRUE
         JOIN relasi_bimbingan rb ON rb.nim = m.nim
         WHERE ta.nim = $1 AND rb.nidn = $2 AND rb.jenis = 'DOSBING_TA' AND rb.is_aktif = TRUE
         FOR UPDATE OF ta`,
        [data.nim, nidn]
      );
      if (ta.rows.length === 0) {
        const error: any = new Error('Mahasiswa bukan bimbingan TA aktif Anda');
        error.statusCode = 403;
        throw error;
      }

      const taId = ta.rows[0].ta_id;

      // Validasi urutan milestone sebelum mencatat bimbingan (T11)
      if (data.tahap_milestone) {
        const milestone = await client.query(
          `SELECT milestone_id, urutan, tahap FROM ta_milestone WHERE ta_id = $1 AND tahap = $2`,
          [taId, data.tahap_milestone]
        );
        if (milestone.rows.length === 0) {
          const error: any = new Error('Tahap milestone tidak ditemukan untuk tugas akhir ini');
          error.statusCode = 400;
          throw error;
        }
        const targetUrutan = Number(milestone.rows[0].urutan);
        const activeRes = await client.query(
          `SELECT urutan, tahap FROM ta_milestone WHERE ta_id = $1 AND status = 'AKTIF' ORDER BY urutan DESC LIMIT 1`,
          [taId]
        );
        if (activeRes.rows.length > 0) {
          const currentUrutan = Number(activeRes.rows[0].urutan);
          if (targetUrutan < currentUrutan) {
            const error: any = new Error(
              `Milestone tidak boleh mundur dari tahap ${activeRes.rows[0].tahap} ke ${data.tahap_milestone}`
            );
            error.statusCode = 400;
            throw error;
          }
          if (targetUrutan > currentUrutan + 1) {
            const error: any = new Error(
              `Milestone tidak boleh melompati tahap (saat ini: ${activeRes.rows[0].tahap})`
            );
            error.statusCode = 400;
            throw error;
          }
        } else if (targetUrutan > 1) {
          const error: any = new Error('Tahap milestone pertama harus dimulai dari Proposal');
          error.statusCode = 400;
          throw error;
        }
      }

      const log = await client.query(
        `INSERT INTO bimbingan_log (
           ta_id, nidn, tgl_bimbingan, jam_mulai, jam_selesai, topik, catatan, milestone_diperbarui, tahap_milestone
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         RETURNING bimbingan_id,
                   TO_CHAR(tgl_bimbingan, 'YYYY-MM-DD') AS tgl_bimbingan,
                   TO_CHAR(jam_mulai, 'HH24:MI') AS jam_mulai,
                   TO_CHAR(jam_selesai, 'HH24:MI') AS jam_selesai,
                   topik, catatan, milestone_diperbarui, tahap_milestone`,
        [
          taId,
          nidn,
          data.tgl_bimbingan,
          data.jam_mulai || null,
          data.jam_selesai || null,
          data.topik,
          data.catatan || null,
          Boolean(data.tahap_milestone),
          data.tahap_milestone || null,
        ]
      );

      // Hitung hari_tanpa_bimbingan berdasarkan tanggal bimbingan terbaru (T6 & S3)
      await client.query(
        `UPDATE tugas_akhir
         SET bimbingan_terverifikasi = bimbingan_terverifikasi + 1,
             hari_tanpa_bimbingan = COALESCE(
               (SELECT GREATEST(0, (CURRENT_DATE - MAX(tgl_bimbingan))::int)
                FROM bimbingan_log
                WHERE ta_id = $1),
               0
             )
         WHERE ta_id = $1`,
        [taId]
      );

      if (data.tahap_milestone) {
        await client.query(
          `UPDATE ta_milestone
           SET status = CASE
             WHEN urutan < (SELECT urutan FROM ta_milestone WHERE ta_id = $1 AND tahap = $2) THEN 'SELESAI'
             WHEN urutan = (SELECT urutan FROM ta_milestone WHERE ta_id = $1 AND tahap = $2) THEN 'AKTIF'
             ELSE 'MENUNGGU'
           END
           WHERE ta_id = $1`,
          [taId, data.tahap_milestone]
        );
      }

      await client.query(
        `INSERT INTO audit_log (user_id, username, kategori, aktivitas, kanal, status, badge_type, waktu)
         VALUES ($1, $2, 'Bimbingan TA', $3, 'DOSBING_TA', 'Tercatat', 'success', NOW())`,
        [userId, username, `Dosen Pembimbing mencatat bimbingan ${ta.rows[0].nama} (${data.nim})`]
      );
      return { bimbingan_id: log.rows[0].bimbingan_id, ...log.rows[0], nim: data.nim };
    });

    // Hitung ulang skor risiko mahasiswa secara otomatis (S6)
    await RiskService.recalculateStudentRisk(data.nim).catch(() => null);
    return created;
  }

  static async assertAdvisee(nim: string, nidn: string) {
    const result = await query(
      `SELECT 1 FROM relasi_bimbingan
       WHERE nim = $1 AND nidn = $2 AND jenis = 'DOSBING_TA' AND is_aktif = TRUE`,
      [nim, nidn]
    );
    if (result.rows.length === 0) {
      const error: any = new Error('Mahasiswa bukan bimbingan TA aktif Anda');
      error.statusCode = 403;
      throw error;
    }
  }
}
