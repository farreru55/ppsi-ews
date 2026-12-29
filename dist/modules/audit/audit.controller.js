"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuditController = void 0;
const audit_service_1 = require("./audit.service");
const response_util_1 = require("../../utils/response.util");
const pdf_report_util_1 = require("../../utils/pdf-report.util");
class AuditController {
    static async getAuditLogs(req, res, next) {
        try {
            const limit = parseInt(req.query.limit || '50', 10);
            const offset = parseInt(req.query.offset || '0', 10);
            const result = await audit_service_1.AuditService.getAuditLogs(limit, offset);
            (0, response_util_1.sendSuccess)(res, result.data, 'Audit log berhasil diambil', 200, {
                page: 1,
                limit,
                total: result.total,
                totalPages: 1,
            });
        }
        catch (error) {
            next(error);
        }
    }
    static async getSystemHealth(_req, res, next) {
        try {
            const health = await audit_service_1.AuditService.getSystemHealth();
            (0, response_util_1.sendSuccess)(res, health, 'Status kesehatan layanan berhasil diambil');
        }
        catch (error) {
            next(error);
        }
    }
    static async downloadGovernanceReport(req, res, next) {
        try {
            const report = await audit_service_1.AuditService.getGovernanceReportData();
            const doc = (0, pdf_report_util_1.createPdfDocument)(42);
            const filename = `laporan-sistem-audit-ews-${(0, pdf_report_util_1.getWibDateSlug)()}.pdf`;
            res.setHeader('Content-Type', 'application/pdf');
            res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
            doc.on('error', (err) => {
                if (res.headersSent)
                    res.destroy(err);
                else
                    next(err);
            });
            doc.pipe(res);
            const levelColor = (level) => level === 'danger' ? pdf_report_util_1.UNDIKA_RED : level === 'warning' ? '#D97706' : '#059669';
            (0, pdf_report_util_1.drawReportHeader)(doc, {
                title: 'Laporan Tata Kelola, Kesehatan Sistem & Audit EWS',
                subtitle: 'Monitoring Layanan, Parameter Aturan, Pemindaian & Rekam Jejak Append-Only (BRL-16)',
                category: 'SEKRETARIS PIMPINAN • EARLY WARNING SYSTEM',
                printedBy: req.user?.username || 'SEKRETARIS_PIMPINAN',
            });
            (0, pdf_report_util_1.drawKpiRow)(doc, [
                {
                    label: 'Background Scanner',
                    value: report.health.scanner.status,
                    subtext: report.health.scanner.detail,
                    accent: levelColor(report.health.scanner.level),
                },
                {
                    label: 'WhatsApp API',
                    value: report.health.whatsapp.status,
                    subtext: report.health.whatsapp.detail,
                    accent: levelColor(report.health.whatsapp.level),
                },
                {
                    label: 'Email SMTP Failover',
                    value: report.health.email.status,
                    subtext: report.health.email.detail,
                    accent: levelColor(report.health.email.level),
                },
                {
                    label: 'Total Audit Log',
                    value: report.totalAuditEntries,
                    subtext: `${report.totalMahasiswaAktif} mhs terpantau`,
                    accent: '#1E293B',
                },
            ]);
            (0, pdf_report_util_1.drawSectionHeading)(doc, 'Ringkasan Cakupan EWS Lintas Program Studi');
            (0, pdf_report_util_1.drawTable)(doc, [
                { title: 'Program Studi', width: 145 },
                { title: 'Total Aktif', width: 60, align: 'center' },
                { title: 'Hijau', width: 58, align: 'center' },
                { title: 'Kuning', width: 58, align: 'center' },
                { title: 'Merah', width: 58, align: 'center' },
                { title: 'Rasio KTW', width: 66, align: 'center' },
                { title: 'Eskalasi Aktif', width: 66, align: 'center' },
            ], report.prodiSummary.map((p) => [
                `${p.namaProdi} (${p.kodeProdi})`,
                String(p.total),
                String(p.hijau),
                String(p.kuning),
                String(p.merah),
                `${p.rasioKtw}%`,
                String(p.eskalasiAktif),
            ]), { emptyMessage: 'Belum ada data program studi.' });
            (0, pdf_report_util_1.drawSectionHeading)(doc, 'Konfigurasi Parameter Aturan EWS Aktif');
            (0, pdf_report_util_1.drawTable)(doc, [
                { title: 'Kode Parameter', width: 110 },
                { title: 'Deskripsi Aturan', width: 186 },
                { title: 'Nilai Aktif', width: 105, align: 'center' },
                { title: 'Terakhir Diperbarui', width: 110, align: 'center' },
            ], report.configRules.map((c) => [
                c.parameter,
                c.nama,
                c.nilai,
                c.updatedAt ? (0, pdf_report_util_1.formatWibTimestamp)(new Date(c.updatedAt)) : '-',
            ]), { emptyMessage: 'Belum ada konfigurasi tersimpan.', boldFirstLineColumns: [0] });
            (0, pdf_report_util_1.drawSectionHeading)(doc, 'Riwayat Eksekusi Pemindaian Risiko (10 Terakhir)');
            (0, pdf_report_util_1.drawTable)(doc, [
                { title: 'ID', width: 48, align: 'center' },
                { title: 'Jenis', width: 62, align: 'center' },
                { title: 'Waktu Mulai', width: 138 },
                { title: 'Waktu Selesai', width: 138 },
                { title: 'Mhs', width: 50, align: 'center' },
                { title: 'Status', width: 75, align: 'center' },
            ], report.recentScans.map((s) => [
                `#${s.scan_id}`,
                s.jenis,
                s.waktu_mulai ? (0, pdf_report_util_1.formatWibTimestamp)(new Date(s.waktu_mulai)) : '-',
                s.waktu_selesai ? (0, pdf_report_util_1.formatWibTimestamp)(new Date(s.waktu_selesai)) : '-',
                String(s.jml_mahasiswa || 0),
                s.status,
            ]), { emptyMessage: 'Belum ada riwayat pemindaian.', boldFirstLineColumns: [0] });
            (0, pdf_report_util_1.drawSectionHeading)(doc, 'Ringkasan Aktivitas Audit per Kategori', `Total: ${report.totalAuditEntries} entri`);
            (0, pdf_report_util_1.drawTable)(doc, [
                { title: 'Kategori Aktivitas', width: 350 },
                { title: 'Jumlah Tercatat (Append-Only)', width: 161, align: 'center' },
            ], report.auditCategorySummary.map((item) => [
                item.kategori,
                `${item.jumlah} entri`,
            ]), { emptyMessage: 'Belum ada data kategori audit.', boldFirstLineColumns: [0] });
            (0, pdf_report_util_1.drawSectionHeading)(doc, 'Rekam Jejak Audit Log Terbaru (Append-Only / BRL-16)', `${report.recentAuditLogs.length} entri terbaru`);
            (0, pdf_report_util_1.drawTable)(doc, [
                { title: 'Waktu', width: 76 },
                { title: 'Kategori', width: 72 },
                { title: 'Aktivitas', width: 195 },
                { title: 'Kanal / Aktor', width: 92 },
                { title: 'Status', width: 76, align: 'center' },
            ], report.recentAuditLogs.map((log) => [
                log.waktu,
                log.kategori,
                log.aktivitas,
                log.kanal,
                log.status,
            ]), { emptyMessage: 'Belum ada aktivitas audit tercatat.', boldFirstLineColumns: [1] });
            (0, pdf_report_util_1.drawSignatureBlock)(doc, [
                {
                    topText: `Surabaya, ${(0, pdf_report_util_1.formatTanggalIndonesia)()}`,
                    roleLabel: 'Sekretaris Pimpinan',
                    name: 'Sekretaris Pimpinan Universitas Dinamika',
                },
            ]);
            (0, pdf_report_util_1.addPageFooters)(doc, 'Laporan Tata Kelola & Audit Log EWS (Append-Only BRL-16)');
            doc.end();
        }
        catch (error) {
            if (res.headersSent) {
                res.destroy(error instanceof Error ? error : undefined);
                return;
            }
            next(error);
        }
    }
}
exports.AuditController = AuditController;
