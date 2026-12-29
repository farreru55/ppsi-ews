import { Request, Response, NextFunction } from 'express';
import { AuditService } from './audit.service';
import { sendSuccess } from '../../utils/response.util';
import {
  UNDIKA_RED,
  addPageFooters,
  createPdfDocument,
  drawKpiRow,
  drawReportHeader,
  drawSectionHeading,
  drawSignatureBlock,
  drawTable,
  formatTanggalIndonesia,
  formatWibTimestamp,
  getWibDateSlug,
} from '../../utils/pdf-report.util';

export class AuditController {
  static async getAuditLogs(req: Request, res: Response, next: NextFunction) {
    try {
      const limit = parseInt((req.query.limit as string) || '50', 10);
      const offset = parseInt((req.query.offset as string) || '0', 10);
      const result = await AuditService.getAuditLogs(limit, offset);
      sendSuccess(res, result.data, 'Audit log berhasil diambil', 200, {
        page: 1,
        limit,
        total: result.total,
        totalPages: 1,
      });
    } catch (error) {
      next(error);
    }
  }

  static async getSystemHealth(_req: Request, res: Response, next: NextFunction) {
    try {
      const health = await AuditService.getSystemHealth();
      sendSuccess(res, health, 'Status kesehatan layanan berhasil diambil');
    } catch (error) {
      next(error);
    }
  }

  static async downloadGovernanceReport(req: Request, res: Response, next: NextFunction) {
    try {
      const report = await AuditService.getGovernanceReportData();
      const doc = createPdfDocument(42);
      const filename = `laporan-sistem-audit-ews-${getWibDateSlug()}.pdf`;
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      doc.on('error', (err) => {
        if (res.headersSent) res.destroy(err);
        else next(err);
      });
      doc.pipe(res);

      const levelColor = (level: string) =>
        level === 'danger' ? UNDIKA_RED : level === 'warning' ? '#D97706' : '#059669';

      drawReportHeader(doc, {
        title: 'Laporan Tata Kelola, Kesehatan Sistem & Audit EWS',
        subtitle: 'Monitoring Layanan, Parameter Aturan, Pemindaian & Rekam Jejak Append-Only (BRL-16)',
        category: 'SEKRETARIS PIMPINAN • EARLY WARNING SYSTEM',
        printedBy: req.user?.username || 'SEKRETARIS_PIMPINAN',
      });

      drawKpiRow(doc, [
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

      drawSectionHeading(doc, 'Ringkasan Cakupan EWS Lintas Program Studi');
      drawTable(
        doc,
        [
          { title: 'Program Studi', width: 145 },
          { title: 'Total Aktif', width: 60, align: 'center' },
          { title: 'Hijau', width: 58, align: 'center' },
          { title: 'Kuning', width: 58, align: 'center' },
          { title: 'Merah', width: 58, align: 'center' },
          { title: 'Rasio KTW', width: 66, align: 'center' },
          { title: 'Eskalasi Aktif', width: 66, align: 'center' },
        ],
        report.prodiSummary.map((p: any) => [
          `${p.namaProdi} (${p.kodeProdi})`,
          String(p.total),
          String(p.hijau),
          String(p.kuning),
          String(p.merah),
          `${p.rasioKtw}%`,
          String(p.eskalasiAktif),
        ]),
        { emptyMessage: 'Belum ada data program studi.' }
      );

      drawSectionHeading(doc, 'Konfigurasi Parameter Aturan EWS Aktif');
      drawTable(
        doc,
        [
          { title: 'Kode Parameter', width: 110 },
          { title: 'Deskripsi Aturan', width: 186 },
          { title: 'Nilai Aktif', width: 105, align: 'center' },
          { title: 'Terakhir Diperbarui', width: 110, align: 'center' },
        ],
        report.configRules.map((c: any) => [
          c.parameter,
          c.nama,
          c.nilai,
          c.updatedAt ? formatWibTimestamp(new Date(c.updatedAt)) : '-',
        ]),
        { emptyMessage: 'Belum ada konfigurasi tersimpan.', boldFirstLineColumns: [0] }
      );

      drawSectionHeading(doc, 'Riwayat Eksekusi Pemindaian Risiko (10 Terakhir)');
      drawTable(
        doc,
        [
          { title: 'ID', width: 48, align: 'center' },
          { title: 'Jenis', width: 62, align: 'center' },
          { title: 'Waktu Mulai', width: 138 },
          { title: 'Waktu Selesai', width: 138 },
          { title: 'Mhs', width: 50, align: 'center' },
          { title: 'Status', width: 75, align: 'center' },
        ],
        report.recentScans.map((s: any) => [
          `#${s.scan_id}`,
          s.jenis,
          s.waktu_mulai ? formatWibTimestamp(new Date(s.waktu_mulai)) : '-',
          s.waktu_selesai ? formatWibTimestamp(new Date(s.waktu_selesai)) : '-',
          String(s.jml_mahasiswa || 0),
          s.status,
        ]),
        { emptyMessage: 'Belum ada riwayat pemindaian.', boldFirstLineColumns: [0] }
      );

      drawSectionHeading(
        doc,
        'Ringkasan Aktivitas Audit per Kategori',
        `Total: ${report.totalAuditEntries} entri`
      );
      drawTable(
        doc,
        [
          { title: 'Kategori Aktivitas', width: 350 },
          { title: 'Jumlah Tercatat (Append-Only)', width: 161, align: 'center' },
        ],
        report.auditCategorySummary.map((item: any) => [
          item.kategori,
          `${item.jumlah} entri`,
        ]),
        { emptyMessage: 'Belum ada data kategori audit.', boldFirstLineColumns: [0] }
      );

      drawSectionHeading(
        doc,
        'Rekam Jejak Audit Log Terbaru (Append-Only / BRL-16)',
        `${report.recentAuditLogs.length} entri terbaru`
      );
      drawTable(
        doc,
        [
          { title: 'Waktu', width: 76 },
          { title: 'Kategori', width: 72 },
          { title: 'Aktivitas', width: 195 },
          { title: 'Kanal / Aktor', width: 92 },
          { title: 'Status', width: 76, align: 'center' },
        ],
        report.recentAuditLogs.map((log: any) => [
          log.waktu,
          log.kategori,
          log.aktivitas,
          log.kanal,
          log.status,
        ]),
        { emptyMessage: 'Belum ada aktivitas audit tercatat.', boldFirstLineColumns: [1] }
      );

      drawSignatureBlock(doc, [
        {
          topText: `Surabaya, ${formatTanggalIndonesia()}`,
          roleLabel: 'Sekretaris Pimpinan',
          name: 'Sekretaris Pimpinan Universitas Dinamika',
        },
      ]);

      addPageFooters(doc, 'Laporan Tata Kelola & Audit Log EWS (Append-Only BRL-16)');
      doc.end();
    } catch (error) {
      if (res.headersSent) {
        res.destroy(error instanceof Error ? error : undefined);
        return;
      }
      next(error);
    }
  }
}
