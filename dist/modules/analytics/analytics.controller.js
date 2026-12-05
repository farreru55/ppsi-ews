"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AnalyticsController = void 0;
const pdfkit_1 = __importDefault(require("pdfkit"));
const analytics_service_1 = require("./analytics.service");
const response_util_1 = require("../../utils/response.util");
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
            if (user.roles.includes('SEKRETARIS_PIMPINAN') && req.query.prodi_id) {
                prodiId = parseInt(req.query.prodi_id, 10);
            }
            const report = await analytics_service_1.AnalyticsService.exportReport(prodiId);
            const filename = `laporan-ktw-${report.generatedAt.slice(0, 10)}.pdf`;
            const doc = new pdfkit_1.default({ size: 'A4', margin: 48 });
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
            const { summary } = report;
            const ensureSpace = (height = 42) => {
                if (doc.y + height > doc.page.height - 48)
                    doc.addPage();
            };
            const drawSectionHeading = (title) => {
                doc.moveDown(0.8).fillColor('#222').font('Helvetica-Bold').fontSize(12)
                    .text(title, 48, doc.y, { width: 499 });
                doc.x = 48;
            };
            doc.fillColor('#C8102E').font('Helvetica-Bold').fontSize(18)
                .text('UNIVERSITAS DINAMIKA', { align: 'center' });
            doc.fillColor('#222').font('Helvetica').fontSize(11)
                .text(report.reportTitle, { align: 'center' });
            doc.moveDown(0.4).strokeColor('#C8102E').lineWidth(2)
                .moveTo(48, doc.y).lineTo(547, doc.y).stroke();
            doc.moveDown(0.8).fontSize(9).fillColor('#64748B')
                .text(`Dibuat: ${new Date(report.generatedAt).toLocaleString('id-ID')}`);
            ensureSpace();
            drawSectionHeading('Ringkasan KTW');
            doc.font('Helvetica').fontSize(10)
                .text(`Mahasiswa aktif: ${summary.summary.total}`, 48)
                .text(`Kelulusan tepat waktu: ${summary.summary.rasioKtw}%`)
                .text(`Status risiko: Hijau ${summary.summary.hijau} | Kuning ${summary.summary.kuning} | Merah ${summary.summary.merah}`);
            ensureSpace(105);
            drawSectionHeading('Grafik Distribusi Status Risiko');
            const riskChartY = doc.y + 8;
            const riskBarX = 190;
            const riskBarWidth = 285;
            summary.statusDistribution.forEach((item, index) => {
                const rowY = riskChartY + index * 24;
                const percentage = Math.max(0, Math.min(100, Number(item.value) || 0));
                doc.font('Helvetica').fontSize(9).fillColor('#334155')
                    .text(item.name, 48, rowY, { width: 136 });
                doc.rect(riskBarX, rowY + 2, riskBarWidth, 12).fill('#E2E8F0');
                if (percentage > 0) {
                    doc.rect(riskBarX, rowY + 2, riskBarWidth * percentage / 100, 12).fill(item.color);
                }
                doc.fillColor('#334155').font('Helvetica-Bold').fontSize(8)
                    .text(`${item.count} (${percentage}%)`, 485, rowY + 1, { width: 62 });
            });
            doc.y = riskChartY + summary.statusDistribution.length * 24 + 2;
            ensureSpace(55);
            drawSectionHeading('Grafik Bottleneck Tugas Akhir');
            doc.font('Helvetica').fontSize(9);
            if (summary.taBottlenecks.length === 0) {
                doc.text('Belum ada data milestone aktif.', 48);
            }
            else {
                const maxBottleneck = Math.max(...summary.taBottlenecks.map((item) => Number(item.jumlah) || 0), 1);
                for (const item of summary.taBottlenecks) {
                    ensureSpace(24);
                    const rowY = doc.y + 2;
                    const count = Math.max(0, Number(item.jumlah) || 0);
                    doc.fillColor('#334155').font('Helvetica').fontSize(9)
                        .text(item.tahap, 48, rowY, { width: 130 });
                    doc.rect(185, rowY + 2, 295, 12).fill('#F1F5F9');
                    if (count > 0) {
                        doc.rect(185, rowY + 2, 295 * count / maxBottleneck, 12).fill('#C8102E');
                    }
                    doc.fillColor('#334155').font('Helvetica-Bold').fontSize(8)
                        .text(String(count), 490, rowY + 1, { width: 55 });
                    doc.y = rowY + 20;
                }
            }
            const trend = summary.ktwTrend.slice(-8);
            ensureSpace(165);
            drawSectionHeading('Grafik Tren KTW per Semester (8 semester terakhir)');
            if (trend.length === 0) {
                doc.font('Helvetica').fontSize(9).text('Belum ada data tren.', 48);
            }
            else {
                const plotX = 82;
                const plotY = doc.y + 10;
                const plotWidth = 430;
                const plotHeight = 100;
                [0, 25, 50, 75, 100].forEach((value) => {
                    const y = plotY + plotHeight - (value / 100) * plotHeight;
                    doc.strokeColor('#E2E8F0').lineWidth(0.5)
                        .moveTo(plotX, y).lineTo(plotX + plotWidth, y).stroke();
                    doc.fillColor('#64748B').font('Helvetica').fontSize(7)
                        .text(`${value}%`, 48, y - 3, { width: 28, align: 'right' });
                });
                const points = trend.map((item, index) => ({
                    x: trend.length === 1 ? plotX + plotWidth / 2 : plotX + index * plotWidth / (trend.length - 1),
                    y: plotY + plotHeight - (Math.max(0, Math.min(100, Number(item.ktw) || 0)) / 100) * plotHeight,
                    item,
                }));
                points.forEach((point, index) => {
                    if (index > 0) {
                        doc.strokeColor('#C8102E').lineWidth(2)
                            .moveTo(points[index - 1].x, points[index - 1].y)
                            .lineTo(point.x, point.y).stroke();
                    }
                    doc.circle(point.x, point.y, 3.5).fill('#C8102E');
                    if (trend.length === 1) {
                        const value = Number(point.item.ktw) || 0;
                        doc.fillColor('#334155').font('Helvetica-Bold').fontSize(8)
                            .text(`${value.toFixed(1)}%`, point.x - 24, Math.max(plotY + 2, point.y - 17), {
                            width: 48,
                            align: 'center',
                        });
                    }
                    const labelWidth = trend.length === 1 ? plotWidth : plotWidth / (trend.length - 1);
                    const labelX = Math.max(plotX, Math.min(plotX + plotWidth - labelWidth, point.x - labelWidth / 2));
                    doc.fillColor('#334155').font('Helvetica').fontSize(7)
                        .text(String(point.item.semester).replace(' (Saat Ini)', ''), labelX, plotY + plotHeight + 8, {
                        width: labelWidth,
                        align: 'center',
                    });
                });
                doc.y = plotY + plotHeight + 22;
            }
            if (summary.escalationMThreshold != null) {
                ensureSpace(32);
                doc.moveDown(0.8).fillColor('#64748B').fontSize(9)
                    .text(`Ambang eskalasi M: ${summary.escalationMThreshold} hari`, 48);
            }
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
