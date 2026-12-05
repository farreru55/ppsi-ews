import { Request, Response, NextFunction } from 'express';
import PDFDocument from 'pdfkit';
import { DoswalService } from './doswal.service';
import { sendError, sendSuccess } from '../../utils/response.util';

export class DoswalController {
  private static async getReport(req: Request) {
    const year = Number(req.query.tahun);
    const quarter = Number(req.query.triwulan);
    if (!Number.isInteger(year) || year < 2000 || year > 2200) {
      const error: any = new Error('Parameter tahun wajib berupa tahun yang valid');
      error.statusCode = 400;
      throw error;
    }
    if (!Number.isInteger(quarter) || quarter < 1 || quarter > 4) {
      const error: any = new Error('Parameter triwulan wajib bernilai 1 sampai 4');
      error.statusCode = 400;
      throw error;
    }
    if (!req.user?.nidn) {
      const error: any = new Error('Akun dosen tidak terhubung dengan NIDN yang valid');
      error.statusCode = 403;
      throw error;
    }
    return DoswalService.getCounselingReport(req.user.nidn, year, quarter);
  }

  static async getCounselingReport(req: Request, res: Response, next: NextFunction) {
    try {
      const report = await DoswalController.getReport(req);
      sendSuccess(res, report, 'Laporan konseling triwulanan berhasil diambil');
    } catch (error) {
      next(error);
    }
  }

  static async downloadCounselingReport(req: Request, res: Response, next: NextFunction) {
    try {
      const report = await DoswalController.getReport(req);
      const doc = new PDFDocument({ size: 'A4', margin: 42 });
      const filename = `laporan-konseling-${report.tahun}-TW${report.triwulan}.pdf`;
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      doc.pipe(res);

      doc.fillColor('#C8102E').fontSize(18).font('Helvetica-Bold').text('UNIVERSITAS DINAMIKA', { align: 'center' });
      doc.fillColor('#222').fontSize(10).font('Helvetica').text('Laporan Konseling Dosen Wali', { align: 'center' });
      doc.moveDown(0.5).moveTo(42, doc.y).lineTo(553, doc.y).strokeColor('#C8102E').lineWidth(2).stroke();
      doc.moveDown(1).fontSize(10).fillColor('#222');
      doc.text(`Dosen Wali: ${report.namaDosenWali}`);
      doc.text(`NIDN: ${req.user?.nidn || '-'}`);
      doc.text(`Periode: Triwulan ${report.triwulan} (${report.periode})`);
      doc.text(`Tahun: ${report.tahun}`);
      doc.moveDown(0.8).font('Helvetica-Bold').text('Ringkasan');
      doc.font('Helvetica').text(`Mahasiswa perwalian aktif: ${report.totalMahasiswaPerwalianAktif}`);
      doc.text(`Mahasiswa dikonseling: ${report.totalDikonseling}`);
      doc.text(
        `Status risiko aktif: Hijau ${report.distribusiStatusRisiko.HIJAU} | Kuning ${report.distribusiStatusRisiko.KUNING} | Merah ${report.distribusiStatusRisiko.MERAH}`
      );
      doc.moveDown(1).font('Helvetica-Bold').text('Rekap hasil konseling');
      doc.moveDown(0.3);

      const columns = [
        { title: 'Tanggal / Mahasiswa', x: 42, width: 132 },
        { title: 'Kendala', x: 178, width: 125 },
        { title: 'Rekomendasi', x: 307, width: 135 },
        { title: 'Target', x: 446, width: 105 },
      ];
      const drawTableHeader = () => {
        const top = doc.y;
        doc.rect(42, top, 511, 20).fill('#FCE8EC');
        doc.fillColor('#7F1023').font('Helvetica-Bold').fontSize(8);
        columns.forEach((column) => doc.text(column.title, column.x + 4, top + 6, { width: column.width - 8 }));
        doc.y = top + 24;
      };
      drawTableHeader();
      doc.font('Helvetica').fontSize(8).fillColor('#222');
      for (const row of report.riwayat) {
        const cellTexts = [
          `${row.tanggal}\n${row.nim} - ${row.nama_mahasiswa}\nAngkatan ${row.angkatan} | ${row.status_risiko}`,
          row.kendala || '-',
          row.rekomendasi || '-',
          row.target || '-',
        ];
        const heights = cellTexts.map((text, index) =>
          doc.heightOfString(text, { width: columns[index].width - 8 })
        );
        const height = Math.max(heights.reduce((maximum, value) => Math.max(maximum, value), 0) + 10, 28);
        if (doc.y + height > 730) {
          doc.addPage();
          drawTableHeader();
        }
        const rowTop = doc.y;
        columns.forEach((column, index) => {
          doc.text(cellTexts[index], column.x + 4, rowTop + 3, { width: column.width - 8, height });
        });
        doc.moveTo(42, rowTop + height).lineTo(553, rowTop + height).strokeColor('#E2E8F0').lineWidth(0.5).stroke();
        doc.y = rowTop + height + 5;
      }

      if (report.riwayat.length === 0) {
        doc.font('Helvetica').fontSize(9).fillColor('#64748B').text('Tidak ada konseling pada periode ini.');
      }
      if (doc.y > 650) doc.addPage();
      doc.moveDown(2).fillColor('#222').fontSize(9).text('Mengetahui,', 365, doc.y, { width: 160, align: 'center' });
      doc.moveDown(4).text('____________________________', 365, doc.y, { width: 160, align: 'center' });
      doc.text('Pengesahan / Kaprodi', 365, doc.y + 3, { width: 160, align: 'center' });
      doc.end();
    } catch (error) {
      if (res.headersSent) {
        res.destroy(error instanceof Error ? error : undefined);
        return;
      }
      if (error instanceof Error && (error as any).statusCode === 400) {
        sendError(res, error.message, 400, 'BAD_REQUEST');
        return;
      }
      next(error);
    }
  }
}
