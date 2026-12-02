"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AnalyticsService = void 0;
const database_1 = require("../../config/database");
class AnalyticsService {
    /**
     * Mengambil agregat kesehatan KTW dan sebaran risiko per prodi (FR8, SDD 4.3).
     */
    static async getKtwAnalytics(prodiId) {
        let sql = `
      SELECT 
        p.prodi_id,
        p.kode_prodi,
        p.nama_prodi,
        COUNT(DISTINCT m.nim) AS total_mahasiswa_aktif,
        COUNT(DISTINCT CASE WHEN v.status = 'HIJAU' THEN m.nim END) AS total_hijau,
        COUNT(DISTINCT CASE WHEN v.status = 'KUNING' THEN m.nim END) AS total_kuning,
        COUNT(DISTINCT CASE WHEN v.status = 'MERAH' THEN m.nim END) AS total_merah,
        ROUND(
          (COUNT(DISTINCT CASE WHEN v.status = 'HIJAU' THEN m.nim END)::NUMERIC / 
           NULLIF(COUNT(DISTINCT m.nim), 0) * 100), 2
        ) AS rasio_ktw_potensial
      FROM program_studi p
      JOIN mahasiswa m ON p.prodi_id = m.prodi_id AND m.status_aktif = true
      LEFT JOIN vw_risk_terkini v ON m.nim = v.nim
    `;
        const params = [];
        if (prodiId) {
            params.push(prodiId);
            sql += ` WHERE p.prodi_id = $1 `;
        }
        sql += ` GROUP BY p.prodi_id, p.kode_prodi, p.nama_prodi ORDER BY p.prodi_id ASC `;
        const res = await (0, database_1.query)(sql, params);
        // Ambil bottleneck analytics (mv_bottleneck_milestone tidak punya kolom prodi_id)
        const bottleneckSql = `
      SELECT tm.tahap,
             COUNT(DISTINCT ta.nim) AS jumlah_mahasiswa,
             ROUND(AVG(COALESCE(tm.tgl_selesai, CURRENT_DATE) - tm.tgl_mulai), 1)
               AS rata_rata_durasi_hari
      FROM ta_milestone tm
      JOIN tugas_akhir ta ON ta.ta_id = tm.ta_id
      GROUP BY tm.tahap
      ORDER BY jumlah_mahasiswa DESC
      LIMIT 20
    `;
        const bottleneckRes = await (0, database_1.query)(bottleneckSql, []);
        const trendParams = [];
        let trendProdiFilter = '';
        if (prodiId) {
            trendParams.push(prodiId);
            trendProdiFilter = `AND m.prodi_id = $1`;
        }
        const trendsRes = await (0, database_1.query)(`WITH semester_scans AS (
         SELECT DISTINCT ON (semester_id) scan_id, semester_id
         FROM scan_run
         WHERE status = 'SELESAI'
         ORDER BY semester_id, waktu_selesai DESC NULLS LAST, scan_id DESC
       )
       SELECT s.tahun_ajaran || ' ' || s.jenis AS semester,
              COUNT(rs.risk_id) AS jumlah_mahasiswa,
              ROUND(
                COUNT(rs.risk_id) FILTER (WHERE rs.status = 'HIJAU')::NUMERIC
                / NULLIF(COUNT(rs.risk_id), 0) * 100,
                2
              ) AS rasio_risiko_rendah
       FROM semester_scans ss
       JOIN semester s ON s.semester_id = ss.semester_id
       JOIN risk_score rs ON rs.scan_id = ss.scan_id
       JOIN mahasiswa m ON m.nim = rs.nim
       WHERE true ${trendProdiFilter}
       GROUP BY s.semester_id, s.tahun_ajaran, s.jenis
       ORDER BY s.semester_id ASC`, trendParams);
        return {
            prodiList: res.rows,
            bottlenecks: bottleneckRes.rows,
            trends: trendsRes.rows,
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
