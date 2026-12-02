"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.IntegrationController = void 0;
const database_1 = require("../../config/database");
const hmac_util_1 = require("../../utils/hmac.util");
const action_plan_service_1 = require("../action-plans/action-plan.service");
const analytics_service_1 = require("../analytics/analytics.service");
const response_util_1 = require("../../utils/response.util");
const zod_1 = require("zod");
const aiWebhookSchema = zod_1.z.object({
    riskId: zod_1.z.coerce.number({ required_error: 'riskId wajib diisi' }),
    deskripsi: zod_1.z.string().min(1, 'deskripsi action plan wajib diisi'),
    tglTarget: zod_1.z.string().optional(),
});
class IntegrationController {
    /**
     * Endpoint data agregat untuk University Dashboard (SD-5, SDD 4.4.4).
     */
    static async getAggregateAnalytics(req, res, next) {
        try {
            const analytics = await analytics_service_1.AnalyticsService.getKtwAnalytics();
            (0, response_util_1.sendSuccess)(res, {
                dashboard: 'University Executive Dashboard Aggregation',
                ktwPerProdi: analytics.prodiList,
                taBottlenecks: analytics.bottlenecks,
                generatedAt: new Date().toISOString(),
            }, 'Data agregat Smart University berhasil diambil');
        }
        catch (error) {
            next(error);
        }
    }
    /**
     * Endpoint daftar ID mahasiswa berisiko untuk Smart Scheduling (SD-5, SDD 4.4.4).
     * Memberikan daftar mahasiswa dengan nilai D/E atau presensi rendah untuk prioritas slot kelas ulang.
     */
    static async getStudentsAtRiskCourses(req, res, next) {
        try {
            const sql = `
        SELECT DISTINCT m.nim, m.nama, m.prodi_id, p.nama_prodi,
               pm.kode_mk, mk.nama_mk,
               ROUND((pm.jml_hadir::numeric / NULLIF(pm.jml_pertemuan, 0) * 100), 2) as persentase_presensi,
               v.status as status_risiko
        FROM mahasiswa m
        JOIN program_studi p ON m.prodi_id = p.prodi_id
        JOIN snapshot_mahasiswa sm ON sm.nim = m.nim
        JOIN presensi_matkul pm ON pm.nim = sm.nim AND pm.scan_id = sm.scan_id
        JOIN mata_kuliah mk ON mk.kode_mk = pm.kode_mk
        JOIN vw_risk_terkini v ON m.nim = v.nim
        LEFT JOIN LATERAL (
          SELECT cr.nilai
          FROM config_rule cr
          WHERE cr.parameter = 'PRESENSI_MIN'
            AND cr.is_aktif = true
            AND (cr.prodi_id = m.prodi_id OR cr.prodi_id IS NULL)
          ORDER BY cr.prodi_id NULLS LAST
          LIMIT 1
        ) attendance_rule ON true
        WHERE sm.snapshot_id = (
                SELECT MAX(latest.snapshot_id)
                FROM snapshot_mahasiswa latest
                WHERE latest.nim = m.nim
              )
          AND (
            (attendance_rule.nilai IS NOT NULL
             AND (pm.jml_hadir::numeric / NULLIF(pm.jml_pertemuan, 0) * 100) < attendance_rule.nilai)
            OR v.status IN ('KUNING', 'MERAH')
          )
        ORDER BY m.nim ASC
      `;
            const resCourses = await (0, database_1.query)(sql);
            (0, response_util_1.sendSuccess)(res, {
                total: resCourses.rows.length,
                students: resCourses.rows,
            }, 'Daftar mahasiswa berisiko untuk Smart Scheduling berhasil diambil');
        }
        catch (error) {
            next(error);
        }
    }
    /**
     * Webhook receiver dari AI Academic Advisor dengan verifikasi HMAC-SHA256 (SD-5, SDD 4.4.4).
     */
    static async receiveAiAdvisorWebhook(req, res, next) {
        try {
            const signature = req.headers['x-ews-signature'];
            const rawPayload = req.rawBody || JSON.stringify(req.body);
            // Verifikasi HMAC signature
            if (!signature || !(0, hmac_util_1.verifyHmacSignature)(rawPayload, signature)) {
                (0, response_util_1.sendError)(res, 'HMAC signature tidak valid atau tidak disertakan', 401, 'INVALID_HMAC_SIGNATURE');
                return;
            }
            const { riskId, deskripsi, tglTarget } = aiWebhookSchema.parse(req.body);
            const createdPlan = await action_plan_service_1.ActionPlanService.createActionPlan(riskId, 'AI_ADVISOR', deskripsi, tglTarget);
            (0, response_util_1.sendSuccess)(res, createdPlan, 'Action plan dari AI Advisor berhasil disimpan ke EWS');
        }
        catch (error) {
            next(error);
        }
    }
}
exports.IntegrationController = IntegrationController;
