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
    static async exportReport(format, prodiId) {
        const data = await this.getKtwAnalytics(prodiId);
        return {
            format,
            generatedAt: new Date().toISOString(),
            reportTitle: 'Laporan Eksekutif Kesehatan KTW & Analisis Bottleneck EWS',
            summary: data,
        };
    }
}
exports.AnalyticsService = AnalyticsService;
