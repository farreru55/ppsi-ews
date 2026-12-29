"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AnalyticsService = void 0;
const database_1 = require("../../config/database");
class AnalyticsService {
    /**
     * Mengambil agregat kesehatan KTW, sebaran status risiko, tren, dan bottleneck TA langsung dari DB.
     */
    static async getKtwAnalytics(prodiId) {
        // 1. Sebaran status risiko terkini dari seluruh mahasiswa aktif
        const distRes = await (0, database_1.query)(`
      SELECT
        COUNT(*) AS total,
        COUNT(*) FILTER (WHERE COALESCE(r.status, 'HIJAU') = 'HIJAU') AS hijau,
        COUNT(*) FILTER (WHERE r.status = 'KUNING') AS kuning,
        COUNT(*) FILTER (WHERE r.status = 'MERAH') AS merah
      FROM mahasiswa m
      LEFT JOIN LATERAL (
        SELECT status FROM risk_score WHERE nim = m.nim ORDER BY tgl_hitung DESC LIMIT 1
      ) r ON true
      WHERE m.status_aktif = true
        AND ($1::integer IS NULL OR m.prodi_id = $1)
    `, [prodiId ?? null]);
        const row = distRes.rows[0] || { total: 0, hijau: 0, kuning: 0, merah: 0 };
        const total = parseInt(row.total || 0, 10);
        const hijau = parseInt(row.hijau || 0, 10);
        const kuning = parseInt(row.kuning || 0, 10);
        const merah = parseInt(row.merah || 0, 10);
        const pct = (val) => (total > 0 ? Math.round((val / total) * 100) : 0);
        const rasioKtw = total > 0 ? Number(((hijau / total) * 100).toFixed(1)) : 0;
        const configRes = await (0, database_1.query)(`SELECT nilai FROM config_rule WHERE parameter = 'M_HARI'`);
        const escalationMThreshold = configRes.rows[0]
            ? Number(configRes.rows[0].nilai)
            : null;
        const statusDistribution = [
            { name: 'Hijau (Aman)', value: pct(hijau), count: hijau, color: '#10B981' },
            { name: 'Kuning (Waspada)', value: pct(kuning), count: kuning, color: '#F59E0B' },
            { name: 'Merah (Red Alert)', value: pct(merah), count: merah, color: '#DC2626' },
        ];
        // 2. Bottleneck tahap TA dari ta_milestone yang sedang AKTIF
        const bnRes = await (0, database_1.query)(`
      SELECT
        tm.urutan,
        tm.tahap,
        COUNT(*) AS jumlah
      FROM ta_milestone tm
      JOIN tugas_akhir ta ON ta.ta_id = tm.ta_id
      JOIN mahasiswa m ON m.nim = ta.nim
      WHERE tm.status = 'AKTIF'
        AND m.status_aktif = true
        AND ($1::integer IS NULL OR m.prodi_id = $1)
      GROUP BY tm.urutan, tm.tahap
      ORDER BY tm.urutan ASC
    `, [prodiId ?? null]);
        const bottleneckCounts = bnRes.rows.map((b) => parseInt(b.jumlah, 10));
        const maxCount = Math.max(total, ...bottleneckCounts, 1);
        const taBottlenecks = bnRes.rows.map((b) => {
            const jumlah = parseInt(b.jumlah, 10);
            return {
                id: b.urutan,
                tahap: b.tahap,
                jumlah,
                max: maxCount,
                ket: `${jumlah} mahasiswa aktif di tahap ini`,
            };
        });
        // 3. Riwayat tren per semester berdasarkan status terakhir tiap mahasiswa
        const trendRes = await (0, database_1.query)(`
      WITH semester_risks AS (
        SELECT
          rs.nim,
          rs.status,
          CASE
            WHEN EXTRACT(MONTH FROM rs.tgl_hitung) = 1
              THEN EXTRACT(YEAR FROM rs.tgl_hitung)::integer - 1
            ELSE EXTRACT(YEAR FROM rs.tgl_hitung)::integer
          END AS tahun_akademik,
          CASE
            WHEN EXTRACT(MONTH FROM rs.tgl_hitung) BETWEEN 2 AND 7 THEN 2
            ELSE 1
          END AS semester,
          ROW_NUMBER() OVER (
            PARTITION BY rs.nim,
              CASE
                WHEN EXTRACT(MONTH FROM rs.tgl_hitung) = 1
                  THEN EXTRACT(YEAR FROM rs.tgl_hitung)::integer - 1
                ELSE EXTRACT(YEAR FROM rs.tgl_hitung)::integer
              END,
              CASE
                WHEN EXTRACT(MONTH FROM rs.tgl_hitung) BETWEEN 2 AND 7 THEN 2
                ELSE 1
              END
            ORDER BY rs.tgl_hitung DESC, rs.risk_id DESC
          ) AS urutan
        FROM risk_score rs
        JOIN mahasiswa m ON m.nim = rs.nim
        WHERE m.status_aktif = true
          AND ($1::integer IS NULL OR m.prodi_id = $1)
      )
      SELECT
        tahun_akademik,
        semester,
        ROUND(
          100.0 * COUNT(*) FILTER (WHERE status = 'HIJAU') / NULLIF(COUNT(*), 0),
          1
        ) AS ktw
      FROM semester_risks
      WHERE urutan = 1
      GROUP BY tahun_akademik, semester
      ORDER BY tahun_akademik, semester
    `, [prodiId ?? null]);
        const currentDate = new Date();
        const month = currentDate.getMonth() + 1;
        const currentAcademicYear = month === 1
            ? currentDate.getFullYear() - 1
            : currentDate.getFullYear();
        const currentSemester = month >= 2 && month <= 7 ? 2 : 1;
        const ktwTrend = trendRes.rows
            .filter((trend) => Number(trend.tahun_akademik) !== currentAcademicYear ||
            Number(trend.semester) !== currentSemester)
            .map((trend) => ({
            tahunAkademik: Number(trend.tahun_akademik),
            semesterUrutan: Number(trend.semester),
            semester: `${trend.tahun_akademik}/${trend.semester}`,
            ktw: Number(trend.ktw),
        }));
        if (total > 0) {
            ktwTrend.push({
                tahunAkademik: currentAcademicYear,
                semesterUrutan: currentSemester,
                semester: `${currentAcademicYear}/${currentSemester} (Saat Ini)`,
                ktw: rasioKtw,
            });
        }
        ktwTrend.sort((a, b) => a.tahunAkademik - b.tahunAkademik || a.semesterUrutan - b.semesterUrutan);
        return {
            summary: { total, hijau, kuning, merah, rasioKtw },
            statusDistribution,
            taBottlenecks,
            ktwTrend: ktwTrend.map(({ semester, ktw }) => ({ semester, ktw })),
            escalationMThreshold,
            timestamp: new Date().toISOString(),
        };
    }
    static async exportReport(prodiId) {
        const [summary, prodiRes, kaprodiRes, cohortRes, triggerRes, escalationsRes, redStudentsRes] = await Promise.all([
            this.getKtwAnalytics(prodiId),
            prodiId
                ? (0, database_1.query)(`SELECT nama_prodi, fakultas FROM program_studi WHERE prodi_id = $1`, [prodiId])
                : (0, database_1.query)(`SELECT nama_prodi, fakultas FROM program_studi ORDER BY prodi_id ASC LIMIT 1`),
            (0, database_1.query)(`SELECT d.nama, d.nidn
           FROM dosen d
           JOIN users u ON u.nidn = d.nidn
           JOIN user_roles ur ON ur.user_id = u.user_id
           JOIN roles r ON r.role_id = ur.role_id
           WHERE r.nama_role = 'KAPRODI'
             AND ($1::integer IS NULL OR d.prodi_id = $1)
           LIMIT 1`, [prodiId ?? null]),
            // Sebaran risiko per angkatan
            (0, database_1.query)(`SELECT m.angkatan,
                  COUNT(*)::int AS total,
                  COUNT(*) FILTER (WHERE COALESCE(r.status, 'HIJAU') = 'HIJAU')::int AS hijau,
                  COUNT(*) FILTER (WHERE r.status = 'KUNING')::int AS kuning,
                  COUNT(*) FILTER (WHERE r.status = 'MERAH')::int AS merah
           FROM mahasiswa m
           LEFT JOIN LATERAL (
             SELECT status FROM risk_score WHERE nim = m.nim ORDER BY tgl_hitung DESC LIMIT 1
           ) r ON TRUE
           WHERE m.status_aktif = TRUE
             AND ($1::integer IS NULL OR m.prodi_id = $1)
           GROUP BY m.angkatan
           ORDER BY m.angkatan DESC`, [prodiId ?? null]),
            // Analisis faktor pemicu risiko utama (BRL-14 tanpa nominal UKT)
            (0, database_1.query)(`SELECT
             COUNT(*) FILTER (WHERE COALESCE(
               (SELECT GREATEST(0, (CURRENT_DATE - MAX(bl.tgl_bimbingan))::int) FROM bimbingan_log bl WHERE bl.ta_id = ta.ta_id),
               ta.hari_tanpa_bimbingan, 0
             ) > 30)::int AS bimbingan_macet,
             COUNT(*) FILTER (WHERE m.presensi_terendah < 75)::int AS presensi_rendah,
             COUNT(*) FILTER (WHERE m.jml_nilai_e > 0)::int AS ada_nilai_e,
             COUNT(*) FILTER (WHERE m.poin_sskm < 100)::int AS sskm_kurang,
             COUNT(*) FILTER (WHERE m.status_ukt = 'MENUNGGAK' AND m.memblokir_pendaftaran = TRUE)::int AS ukt_blokir,
             COUNT(*) FILTER (WHERE COALESCE(m.skor_toefl, 0) < 450)::int AS toefl_kurang,
             COUNT(*) FILTER (WHERE m.sisa_masa_studi <= 2)::int AS masa_studi_kritis
           FROM mahasiswa m
           LEFT JOIN tugas_akhir ta ON ta.nim = m.nim
           WHERE m.status_aktif = TRUE
             AND ($1::integer IS NULL OR m.prodi_id = $1)`, [prodiId ?? null]),
            // Daftar eskalasi prodi
            (0, database_1.query)(`SELECT e.esc_id AS id, e.nim, m.nama, e.hari, e.pemicu, e.keterangan,
                  e.ditindaklanjuti, e.catatan_kaprodi AS "catatanKaprodi",
                  COALESCE(r.status, 'HIJAU') AS "statusRisiko"
           FROM escalations e
           JOIN mahasiswa m ON m.nim = e.nim
           LEFT JOIN LATERAL (
             SELECT status FROM risk_score WHERE nim = m.nim ORDER BY tgl_hitung DESC LIMIT 1
           ) r ON TRUE
           WHERE ($1::integer IS NULL OR m.prodi_id = $1)
             AND (e.ditindaklanjuti = TRUE OR COALESCE(r.status, 'HIJAU') IN ('MERAH', 'KUNING'))
           ORDER BY e.ditindaklanjuti ASC, e.hari DESC
           LIMIT 30`, [prodiId ?? null]),
            // Daftar mahasiswa Red Alert (MERAH)
            (0, database_1.query)(`SELECT m.nim, m.nama, m.angkatan,
                  COALESCE(r.skor_total, 0) AS skor,
                  COALESCE(r.pemicu_utama, '-') AS "pemicuUtama",
                  dw.nama AS "dosenWali",
                  db.nama AS "dosbingTa"
           FROM mahasiswa m
           LEFT JOIN LATERAL (
             SELECT skor_total, status, pemicu_utama
             FROM risk_score WHERE nim = m.nim ORDER BY tgl_hitung DESC LIMIT 1
           ) r ON TRUE
           LEFT JOIN LATERAL (
             SELECT d.nama FROM relasi_bimbingan rb JOIN dosen d ON d.nidn = rb.nidn
             WHERE rb.nim = m.nim AND rb.jenis = 'DOSEN_WALI' AND rb.is_aktif = TRUE LIMIT 1
           ) dw ON TRUE
           LEFT JOIN LATERAL (
             SELECT d.nama FROM relasi_bimbingan rb JOIN dosen d ON d.nidn = rb.nidn
             WHERE rb.nim = m.nim AND rb.jenis = 'DOSBING_TA' AND rb.is_aktif = TRUE LIMIT 1
           ) db ON TRUE
           WHERE m.status_aktif = TRUE
             AND r.status = 'MERAH'
             AND ($1::integer IS NULL OR m.prodi_id = $1)
           ORDER BY r.skor_total DESC, m.nama ASC
           LIMIT 30`, [prodiId ?? null]),
        ]);
        const t = triggerRes.rows[0] || {};
        const triggerBreakdown = [
            { faktor: 'Bimbingan TA Macet (> 30 hari)', jumlah: Number(t.bimbingan_macet || 0), kategori: 'Progres TA (BRL-05)' },
            { faktor: 'Presensi Kuliah < 75%', jumlah: Number(t.presensi_rendah || 0), kategori: 'Akademik (BRL-06)' },
            { faktor: 'Terdapat Nilai E pada Transkrip', jumlah: Number(t.ada_nilai_e || 0), kategori: 'Akademik' },
            { faktor: 'Poin SSKM < 100 Poin', jumlah: Number(t.sskm_kurang || 0), kategori: 'SSKM' },
            { faktor: 'Status UKT Menunggak (Blokir Sidang)', jumlah: Number(t.ukt_blokir || 0), kategori: 'Keuangan (BRL-08/14)' },
            { faktor: 'Skor TOEFL < 450', jumlah: Number(t.toefl_kurang || 0), kategori: 'Prasyarat Yudisium' },
            { faktor: 'Sisa Masa Studi <= 2 Semester', jumlah: Number(t.masa_studi_kritis || 0), kategori: 'Batas Studi (BRL-09)' },
        ].sort((a, b) => b.jumlah - a.jumlah);
        const cohortBreakdown = cohortRes.rows.map((c) => {
            const total = Number(c.total || 0);
            const hijau = Number(c.hijau || 0);
            return {
                angkatan: c.angkatan,
                total,
                hijau,
                kuning: Number(c.kuning || 0),
                merah: Number(c.merah || 0),
                rasioKtw: total > 0 ? Number(((hijau / total) * 100).toFixed(1)) : 0,
            };
        });
        const prodiRow = prodiRes.rows[0];
        const kaprodiRow = kaprodiRes.rows[0];
        return {
            generatedAt: new Date().toISOString(),
            reportTitle: 'Laporan Eksekutif Kesehatan KTW & Analisis Bottleneck EWS',
            prodiInfo: {
                namaProdi: prodiId ? (prodiRow?.nama_prodi || 'Program Studi') : 'Seluruh Program Studi (Institusi)',
                fakultas: prodiRow?.fakultas || 'Universitas Dinamika',
                namaKaprodi: kaprodiRow?.nama || 'Ketua Program Studi',
                nidnKaprodi: kaprodiRow?.nidn || '',
            },
            summary,
            cohortBreakdown,
            triggerBreakdown,
            escalations: escalationsRes.rows,
            redAlertStudents: redStudentsRes.rows.map((s) => ({
                ...s,
                skor: Math.round(Number(s.skor || 0)),
            })),
        };
    }
}
exports.AnalyticsService = AnalyticsService;
