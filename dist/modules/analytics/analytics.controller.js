"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AnalyticsController = void 0;
const analytics_service_1 = require("./analytics.service");
const response_util_1 = require("../../utils/response.util");
const pdf_report_util_1 = require("../../utils/pdf-report.util");
class AnalyticsController {
    static async getKtwAnalytics(req, res, next) {
        try {
            const user = req.user;
            let prodiId = user.prodiId;
            if (user.roles.includes('SEKRETARIS_PIMPINAN') && req.query.prodi_id) {
                prodiId = parseInt(req.query.prodi_id, 10);
            }
            const data = await analytics_service_1.AnalyticsService.getKtwAnalytics(prodiId);
            (0, response_util_1.sendSuccess)(res, data, 'Data analitik KTW berhasil diambil');
        }
        catch (error) {
            next(error);
        }
    }
    static async exportReport(req, res, next) {
        try {
            const format = (req.query.format || 'pdf').toLowerCase();
            if (format !== 'pdf') {
                const error = new Error('Format ekspor yang didukung saat ini adalah PDF');
                error.statusCode = 400;
                throw error;
            }
            const user = req.user;
            let prodiId = user.prodiId;
            if (user.roles.includes('SEKRETARIS_PIMPINAN')) {
                prodiId = req.query.prodi_id ? parseInt(req.query.prodi_id, 10) : null;
            }
            const report = await analytics_service_1.AnalyticsService.exportReport(prodiId);
            const filename = `laporan-ktw-${(0, pdf_report_util_1.getWibDateSlug)()}.pdf`;
            const doc = (0, pdf_report_util_1.createPdfDocument)(42);
            res.setHeader('Content-Type', 'application/pdf');
            res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
            doc.on('error', (error) => {
                if (res.headersSent) {
                    res.destroy(error);
                    return;
                }
                next(error);
            });
            doc.pipe(res);
            const { summary, prodiInfo, cohortBreakdown, triggerBreakdown, escalations, redAlertStudents } = report;
            const left = doc.page.margins.left;
            const pendingEscalations = escalations.filter((e) => !e.ditindaklanjuti).length;
            const resolvedEscalations = escalations.filter((e) => e.ditindaklanjuti).length;
            (0, pdf_report_util_1.drawReportHeader)(doc, {
                title: 'Laporan Eksekutif Kesehatan KTW & Bottleneck TA',
                subtitle: `${prodiInfo.namaProdi} • ${prodiInfo.fakultas}`,
                category: 'EXECUTIVE REPORT KAPRODI • EARLY WARNING SYSTEM',
                printedBy: user.username,
            });
            (0, pdf_report_util_1.drawKpiRow)(doc, [
                {
                    label: 'Mahasiswa Aktif',
                    value: summary.summary.total,
                    subtext: `Hijau: ${summary.summary.hijau} mhs`,
                    accent: '#1E293B',
                },
                {
                    label: 'Rasio KTW (Hijau)',
                    value: `${summary.summary.rasioKtw}%`,
                    subtext: 'Potensi lulus tepat waktu',
                    accent: summary.summary.rasioKtw >= 75 ? '#059669' : '#D97706',
                },
                {
                    label: 'Waspada (Kuning)',
                    value: summary.summary.kuning,
                    subtext: 'Perlu pendampingan',
                    accent: '#D97706',
                },
                {
                    label: 'Red Alert (Merah)',
                    value: summary.summary.merah,
                    subtext: 'Prioritas intervensi',
                    accent: pdf_report_util_1.UNDIKA_RED,
                },
                {
                    label: 'Eskalasi Aktif',
                    value: pendingEscalations,
                    subtext: `Selesai: ${resolvedEscalations} kasus`,
                    accent: pendingEscalations > 0 ? pdf_report_util_1.UNDIKA_RED : '#059669',
                },
            ]);
            // Grafik 1: Distribusi Status Risiko
            (0, pdf_report_util_1.ensureSpace)(doc, 105);
            (0, pdf_report_util_1.drawSectionHeading)(doc, 'Grafik Distribusi Status Risiko');
            const riskChartY = doc.y + 4;
            const riskBarX = 185;
            const riskBarWidth = 295;
            summary.statusDistribution.forEach((item, index) => {
                const rowY = riskChartY + index * 22;
                const percentage = Math.max(0, Math.min(100, Number(item.value) || 0));
                doc.font('Helvetica').fontSize(8.5).fillColor('#334155')
                    .text(item.name, left, rowY, { width: 135 });
                doc.rect(riskBarX, rowY + 1, riskBarWidth, 11).fill('#E2E8F0');
                if (percentage > 0) {
                    doc.rect(riskBarX, rowY + 1, (riskBarWidth * percentage) / 100, 11).fill(item.color);
                }
                doc.fillColor('#334155').font('Helvetica-Bold').fontSize(8)
                    .text(`${item.count} (${percentage}%)`, 488, rowY, { width: 65, align: 'right' });
            });
            doc.y = riskChartY + summary.statusDistribution.length * 22 + 6;
            doc.x = left;
            // Grafik 2: Bottleneck Tugas Akhir
            (0, pdf_report_util_1.ensureSpace)(doc, 60);
            (0, pdf_report_util_1.drawSectionHeading)(doc, 'Grafik Bottleneck Milestone Tugas Akhir');
            if (summary.taBottlenecks.length === 0) {
                doc.fillColor('#64748B').font('Helvetica').fontSize(8.5).text('Belum ada data milestone aktif.', left);
                doc.moveDown(0.5);
            }
            else {
                const maxBottleneck = Math.max(...summary.taBottlenecks.map((item) => Number(item.jumlah) || 0), 1);
                for (const item of summary.taBottlenecks) {
                    (0, pdf_report_util_1.ensureSpace)(doc, 22);
                    const rowY = doc.y + 2;
                    const count = Math.max(0, Number(item.jumlah) || 0);
                    doc.fillColor('#334155').font('Helvetica').fontSize(8.5)
                        .text(`${item.id}. ${item.tahap}`, left, rowY, { width: 135 });
                    doc.rect(185, rowY + 1, 295, 11).fill('#F1F5F9');
                    if (count > 0) {
                        doc.rect(185, rowY + 1, (295 * count) / maxBottleneck, 11).fill(pdf_report_util_1.UNDIKA_RED);
                    }
                    doc.fillColor('#334155').font('Helvetica-Bold').fontSize(8)
                        .text(`${count} mhs`, 488, rowY, { width: 65, align: 'right' });
                    doc.y = rowY + 19;
                }
            }
            doc.y += 4;
            doc.x = left;
            // Grafik 3: Tren KTW per Semester
            const trend = summary.ktwTrend.slice(-8);
            (0, pdf_report_util_1.ensureSpace)(doc, 155);
            (0, pdf_report_util_1.drawSectionHeading)(doc, 'Grafik Tren KTW per Semester', summary.escalationMThreshold != null ? `Ambang Eskalasi M = ${summary.escalationMThreshold} hari` : undefined);
            if (trend.length === 0) {
                doc.fillColor('#64748B').font('Helvetica').fontSize(8.5).text('Belum ada data tren semester.', left);
            }
            else {
                const plotX = 76;
                const plotY = doc.y + 8;
                const plotWidth = 445;
                const plotHeight = 92;
                [0, 25, 50, 75, 100].forEach((value) => {
                    const y = plotY + plotHeight - (value / 100) * plotHeight;
                    doc.strokeColor('#E2E8F0').lineWidth(0.5)
                        .moveTo(plotX, y).lineTo(plotX + plotWidth, y).stroke();
                    doc.fillColor('#64748B').font('Helvetica').fontSize(7)
                        .text(`${value}%`, left, y - 3, { width: 28, align: 'right' });
                });
                const points = trend.map((item, index) => ({
                    x: trend.length === 1
                        ? plotX + plotWidth / 2
                        : plotX + 18 + (index * (plotWidth - 36)) / (trend.length - 1),
                    y: plotY + plotHeight - (Math.max(0, Math.min(100, Number(item.ktw) || 0)) / 100) * plotHeight,
                    item,
                }));
                points.forEach((point, index) => {
                    if (index > 0) {
                        doc.strokeColor(pdf_report_util_1.UNDIKA_RED).lineWidth(2)
                            .moveTo(points[index - 1].x, points[index - 1].y)
                            .lineTo(point.x, point.y).stroke();
                    }
                    doc.circle(point.x, point.y, 3.5).fill(pdf_report_util_1.UNDIKA_RED);
                    const value = Number(point.item.ktw) || 0;
                    const valX = Math.max(plotX + 2, Math.min(plotX + plotWidth - 46, point.x - 22));
                    doc.fillColor('#334155').font('Helvetica-Bold').fontSize(7.5)
                        .text(`${value.toFixed(1)}%`, valX, Math.max(plotY + 2, point.y - 14), {
                        width: 44,
                        align: 'center',
                    });
                    const labelWidth = trend.length === 1 ? plotWidth : (plotWidth - 20) / trend.length;
                    const labelX = Math.max(plotX, Math.min(plotX + plotWidth - labelWidth, point.x - labelWidth / 2));
                    doc.fillColor('#334155').font('Helvetica').fontSize(7)
                        .text(String(point.item.semester).replace(' (Saat Ini)', ''), labelX, plotY + plotHeight + 6, {
                        width: labelWidth,
                        align: 'center',
                    });
                });
                doc.y = plotY + plotHeight + 24;
            }
            doc.x = left;
            // Tabel 1: Sebaran Risiko per Angkatan
            (0, pdf_report_util_1.drawSectionHeading)(doc, 'Sebaran Risiko & Rasio KTW per Angkatan');
            (0, pdf_report_util_1.drawTable)(doc, [
                { title: 'Angkatan', width: 85, align: 'center' },
                { title: 'Total Aktif', width: 85, align: 'center' },
                { title: 'Hijau (Aman)', width: 85, align: 'center' },
                { title: 'Kuning (Waspada)', width: 90, align: 'center' },
                { title: 'Merah (Red Alert)', width: 90, align: 'center' },
                { title: 'Rasio KTW', width: 76, align: 'center' },
            ], cohortBreakdown.map((c) => [
                String(c.angkatan),
                String(c.total),
                String(c.hijau),
                String(c.kuning),
                String(c.merah),
                `${c.rasioKtw}%`,
            ]), { emptyMessage: 'Belum ada data mahasiswa aktif.' });
            // Tabel 2: Analisis Faktor Pemicu Risiko Utama
            (0, pdf_report_util_1.drawSectionHeading)(doc, 'Analisis Faktor Pemicu Risiko Utama');
            (0, pdf_report_util_1.drawTable)(doc, [
                { title: 'Faktor Pemicu Risiko', width: 255 },
                { title: 'Pilar / Aturan EWS', width: 156 },
                { title: 'Mahasiswa Terdampak', width: 100, align: 'center' },
            ], triggerBreakdown.map((item) => [
                item.faktor,
                item.kategori,
                `${item.jumlah} mhs`,
            ]));
            // Tabel 3: Antrean Eskalasi & Status Keputusan Prodi
            (0, pdf_report_util_1.drawSectionHeading)(doc, 'Daftar Kasus Eskalasi & Keputusan Tindak Lanjut Prodi', `${pendingEscalations} aktif • ${resolvedEscalations} selesai`);
            (0, pdf_report_util_1.drawTable)(doc, [
                { title: 'Mahasiswa', width: 114 },
                { title: 'Durasi', width: 48, align: 'center' },
                { title: 'Pemicu Eskalasi', width: 124 },
                { title: 'Status', width: 65, align: 'center' },
                { title: 'Catatan / Keputusan Prodi', width: 160 },
            ], escalations.map((e) => [
                `${e.nama}\n${e.nim} (${e.statusRisiko})`,
                `${e.hari} hari`,
                e.pemicu || '-',
                e.ditindaklanjuti ? 'SELESAI' : 'MENUNGGU',
                e.ditindaklanjuti ? (e.catatanKaprodi || '-') : (e.keterangan || '-'),
            ]), { emptyMessage: 'Tidak ada kasus eskalasi kritis pada prodi ini.', boldFirstLineColumns: [0] });
            // Tabel 4: Daftar Mahasiswa Red Alert (MERAH)
            (0, pdf_report_util_1.drawSectionHeading)(doc, 'Daftar Mahasiswa Red Alert (Status MERAH)', `${redAlertStudents.length} mahasiswa`);
            (0, pdf_report_util_1.drawTable)(doc, [
                { title: 'Mahasiswa', width: 114 },
                { title: 'Skor', width: 42, align: 'center' },
                { title: 'Pemicu Utama', width: 155 },
                { title: 'Dosen Wali', width: 100 },
                { title: 'Dosen Pembimbing TA', width: 100 },
            ], redAlertStudents.map((s) => [
                `${s.nama}\n${s.nim} (Angk. ${s.angkatan})`,
                String(s.skor),
                s.pemicuUtama || '-',
                s.dosenWali || '-',
                s.dosbingTa || '-',
            ]), { emptyMessage: 'Tidak ada mahasiswa berstatus Red Alert (MERAH) saat ini.', boldFirstLineColumns: [0] });
            (0, pdf_report_util_1.drawSignatureBlock)(doc, [
                {
                    topText: `Surabaya, ${(0, pdf_report_util_1.formatTanggalIndonesia)()}`,
                    roleLabel: `Ketua Program Studi ${prodiInfo.namaProdi}`,
                    name: prodiInfo.namaKaprodi,
                    idLabel: prodiInfo.nidnKaprodi ? `NIDN. ${prodiInfo.nidnKaprodi}` : prodiInfo.fakultas,
                },
            ]);
            (0, pdf_report_util_1.addPageFooters)(doc, `Laporan Eksekutif KTW • ${prodiInfo.namaProdi}`);
            doc.end();
        }
        catch (error) {
            if (res.headersSent) {
                res.destroy(error instanceof Error ? error : undefined);
                return;
            }
            if (error instanceof Error && error.statusCode === 400) {
                (0, response_util_1.sendError)(res, error.message, 400, 'BAD_REQUEST');
                return;
            }
            next(error);
        }
    }
}
exports.AnalyticsController = AnalyticsController;
