import { Request, Response, NextFunction } from 'express';
import { DoswalService } from './doswal.service';
import { sendError, sendSuccess } from '../../utils/response.util';
import {
  UNDIKA_RED,
  addPageFooters,
  createPdfDocument,
  drawKeyValueBox,
  drawKpiRow,
  drawReportHeader,
  drawSectionHeading,
  drawSignatureBlock,
  drawTable,
  formatTanggalIndonesia,
  formatTanggalSingkat,
} from '../../utils/pdf-report.util';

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
      const doc = createPdfDocument(42);
      const filename = `laporan-konseling-${report.tahun}-TW${report.triwulan}.pdf`;
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      doc.on('error', (err) => {
        if (res.headersSent) res.destroy(err);
        else next(err);
      });
      doc.pipe(res);

      drawReportHeader(doc, {
        title: 'Laporan Perwalian & Konseling Triwulanan',
        subtitle: `${report.prodi} • Triwulan ${report.triwulan} (${report.periodeLabel})`,
        category: 'DOSEN WALI • EARLY WARNING SYSTEM',
        printedBy: report.namaDosenWali,
      });

      drawKeyValueBox(doc, [
        ['Dosen Wali', report.namaDosenWali],
        ['NIDN', report.nidn],
        ['Program Studi', report.prodi],
        ['Periode Laporan', `Triwulan ${report.triwulan} (${report.periodeLabel})`],
      ]);

      const totalBerisiko =
        Number(report.distribusiStatusRisiko.MERAH || 0) +
        Number(report.distribusiStatusRisiko.KUNING || 0);

      drawKpiRow(doc, [
        {
          label: 'Perwalian Aktif',
          value: report.totalMahasiswaPerwalianAktif,
          subtext: `Hijau: ${report.distribusiStatusRisiko.HIJAU}`,
          accent: '#1E293B',
        },
        {
          label: 'Status Merah / Kuning',
          value: `${report.distribusiStatusRisiko.MERAH} / ${report.distribusiStatusRisiko.KUNING}`,
          subtext: `${totalBerisiko} mahasiswa berisiko`,
          accent: report.distribusiStatusRisiko.MERAH > 0 ? UNDIKA_RED : '#D97706',
        },
        {
          label: 'Dikonseling Periode Ini',
          value: report.totalDikonseling,
          subtext: `${report.totalSesiKonseling} sesi tercatat`,
          accent: '#059669',
        },
        {
          label: 'Berisiko Belum Konseling',
          value: report.belumDikonselingBerisiko,
          subtext: 'Prioritas tindak lanjut',
          accent: report.belumDikonselingBerisiko > 0 ? UNDIKA_RED : '#059669',
        },
      ]);

      // Bagian 1: Daftar Prioritas Mahasiswa Berisiko (Kuning & Merah) - BRL-14 tanpa nominal UKT
      drawSectionHeading(
        doc,
        'Daftar Prioritas Mahasiswa Perwalian Berisiko (Kuning & Merah)',
        `${report.mahasiswaBerisiko.length} mahasiswa`
      );

      drawTable(
        doc,
        [
          { title: 'Mahasiswa', width: 108 },
          { title: 'Risiko', width: 56, align: 'center' },
          { title: 'Indikator Akademik & TA', width: 125 },
          { title: 'Status UKT', width: 68, align: 'center' },
          { title: 'Pemicu Utama', width: 94 },
          { title: 'Konseling', width: 60, align: 'center' },
        ],
        report.mahasiswaBerisiko.map((m: any) => [
          `${m.nama}\n${m.nim} (Angk. ${m.angkatan})`,
          `${m.status}\n${m.skor}/100`,
          `IPK ${m.ipk ?? '-'} | Pres ${m.presensi ?? '-'}%\nTOEFL ${m.toefl ?? '-'} | SSKM ${m.sskm ?? 0}\nJeda TA: ${m.hariTanpaBimbingan} hr`,
          m.statusUkt === 'LUNAS'
            ? 'LUNAS'
            : m.memblokirPendaftaran
            ? 'MENUNGGAK\n(Blokir)'
            : 'MENUNGGAK',
          m.pemicuUtama || '-',
          m.sudahDikonselingPeriodeIni ? 'SUDAH' : 'BELUM',
        ]),
        {
          emptyMessage: 'Seluruh mahasiswa perwalian aktif saat ini berada pada status HIJAU (aman).',
          boldFirstLineColumns: [0],
        }
      );

      // Bagian 2: Rekap Hasil Konseling Akademik pada Triwulan Terpilih
      drawSectionHeading(
        doc,
        `Rekap Hasil Konseling Akademik - Triwulan ${report.triwulan} ${report.tahun}`,
        `${report.riwayat.length} sesi`
      );

      drawTable(
        doc,
        [
          { title: 'No', width: 26, align: 'center' },
          { title: 'Tanggal / Mahasiswa', width: 120 },
          { title: 'Kendala Utama', width: 144 },
          { title: 'Rekomendasi Tindak Lanjut', width: 153 },
          { title: 'Target', width: 68, align: 'center' },
        ],
        report.riwayat.map((row: any, idx: number) => [
          String(idx + 1),
          `${row.nama_mahasiswa}\n${formatTanggalSingkat(row.tanggal)} • ${row.nim} (${row.status_risiko})`,
          row.kendala || '-',
          row.rekomendasi || '-',
          row.target ? formatTanggalSingkat(row.target) : '-',
        ]),
        {
          emptyMessage: 'Tidak ada catatan konseling akademik pada periode triwulan ini.',
          boldFirstLineColumns: [1],
        }
      );

      drawSignatureBlock(doc, [
        {
          topText: 'Disusun oleh,',
          roleLabel: 'Dosen Wali',
          name: report.namaDosenWali,
          idLabel: `NIDN. ${report.nidn}`,
        },
        {
          topText: `Surabaya, ${formatTanggalIndonesia()}`,
          roleLabel: 'Mengetahui, Ketua Program Studi',
          name: report.namaKaprodi,
          idLabel: report.nidnKaprodi ? `NIDN. ${report.nidnKaprodi}` : report.prodi,
        },
      ]);

      addPageFooters(doc, `Laporan Konseling Dosen Wali TW${report.triwulan}/${report.tahun} • ${report.namaDosenWali}`);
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
