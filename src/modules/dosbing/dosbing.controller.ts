import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { DosbingService } from './dosbing.service';
import { CounselingService } from '../counseling/counseling.service';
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
  getWibDateSlug,
  renderKartuBimbinganPage,
} from '../../utils/pdf-report.util';

const TIME_HHMM_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

const bimbinganSchema = z
  .object({
    nim: z.string().min(1),
    tgl_bimbingan: z.string().date(),
    jam_mulai: z.string().regex(TIME_HHMM_REGEX, 'Format jam mulai tidak valid (HH:MM)'),
    jam_selesai: z.string().regex(TIME_HHMM_REGEX, 'Format jam selesai tidak valid (HH:MM)'),
    topik: z.string().trim().min(1, 'Topik bimbingan wajib diisi').max(255),
    catatan: z.string().optional(),
    tahap_milestone: z.string().optional(),
  })
  .refine((data) => data.jam_selesai > data.jam_mulai, {
    message: 'Jam selesai harus lebih besar dari jam mulai',
    path: ['jam_selesai'],
  });

const getTodayWibDate = () => {
  const nowWib = new Date(Date.now() + 7 * 60 * 60 * 1000);
  return nowWib.toISOString().slice(0, 10);
};

const counselingSchema = z
  .object({
    nim: z.string().min(1),
    tglKonseling: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Format tanggal konseling tidak valid (YYYY-MM-DD)'),
    target: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Format tanggal target tidak valid (YYYY-MM-DD)').optional().or(z.literal('')),
    catatan: z.string().trim().min(1, 'Catatan kendala wajib diisi'),
    tindakLanjut: z.string().trim().min(1, 'Rekomendasi tindak lanjut wajib diisi'),
  })
  .refine((data) => data.tglKonseling <= getTodayWibDate(), {
    message: 'Tanggal pertemuan konseling tidak boleh melebihi hari ini',
    path: ['tglKonseling'],
  })
  .refine((data) => !data.target || data.target >= data.tglKonseling, {
    message: 'Tanggal target evaluasi tidak boleh sebelum tanggal pertemuan',
    path: ['target'],
  });

export class DosbingController {
  static async getAdviseeBimbinganHistory(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user?.nidn) {
        sendError(res, 'Akun dosen tidak terhubung dengan NIDN yang valid', 403, 'FORBIDDEN');
        return;
      }
      const data = await DosbingService.getAdviseeBimbinganHistory(req.user.nidn);
      sendSuccess(res, data, 'Riwayat bimbingan TA berhasil diambil');
    } catch (error) {
      next(error);
    }
  }

  static async getAdvisees(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user?.nidn) {
        sendError(res, 'Akun dosen tidak terhubung dengan NIDN yang valid', 403, 'FORBIDDEN');
        return;
      }
      const data = await DosbingService.getAdvisees(req.user.nidn);
      sendSuccess(res, data, 'Daftar mahasiswa bimbingan TA aktif berhasil diambil');
    } catch (error) {
      next(error);
    }
  }

  static async getBimbinganHistory(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user?.nidn) {
        sendError(res, 'Akun dosen tidak terhubung dengan NIDN yang valid', 403, 'FORBIDDEN');
        return;
      }
      await DosbingService.assertAdvisee(req.params.nim, req.user.nidn);
      const data = await DosbingService.getBimbinganHistory(req.params.nim, req.user.nidn);
      sendSuccess(res, data, 'Riwayat bimbingan berhasil diambil');
    } catch (error) {
      next(error);
    }
  }

  static async createBimbingan(req: Request, res: Response, next: NextFunction) {
    try {
      const data = bimbinganSchema.parse(req.body);
      if (!req.user?.nidn) {
        sendError(res, 'Akun dosen tidak terhubung dengan NIDN yang valid', 403, 'FORBIDDEN');
        return;
      }
      const created = await DosbingService.createBimbingan(
        req.user.nidn,
        req.user.userId,
        req.user.username,
        data
      );
      sendSuccess(res, created, 'Bimbingan TA berhasil dicatat', 201);
    } catch (error) {
      next(error);
    }
  }

  static async createCounseling(req: Request, res: Response, next: NextFunction) {
    try {
      const data = counselingSchema.parse(req.body);
      if (!req.user?.nidn) {
        sendError(res, 'Akun dosen tidak terhubung dengan NIDN yang valid', 403, 'FORBIDDEN');
        return;
      }
      await DosbingService.assertAdvisee(data.nim, req.user.nidn);
      const created = await CounselingService.createCounseling(
        data.nim,
        req.user.nidn,
        {
          tglKonseling: data.tglKonseling,
          target: data.target,
          catatan: data.catatan,
          tindakLanjut: data.tindakLanjut,
        },
        req.user.userId,
        'TA'
      );
      sendSuccess(res, created, 'Tindak lanjut konseling TA berhasil dicatat', 201);
    } catch (error) {
      next(error);
    }
  }

  static async downloadKartuBimbingan(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user?.nidn) {
        sendError(res, 'Akun dosen tidak terhubung dengan NIDN yang valid', 403, 'FORBIDDEN');
        return;
      }
      const nim = req.params.nim;
      await DosbingService.assertAdvisee(nim, req.user.nidn);
      const data = await DosbingService.getKartuBimbinganData(nim, req.user.nidn);

      const doc = createPdfDocument(42);
      const filename = `kartu-bimbingan-ta-${nim}-${getWibDateSlug()}.pdf`;
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      doc.on('error', (err) => {
        if (res.headersSent) res.destroy(err);
        else next(err);
      });
      doc.pipe(res);

      renderKartuBimbinganPage(doc, data);
      addPageFooters(doc, `Kartu Bimbingan Tugas Akhir • ${data.nim} - ${data.nama}`);
      doc.end();
    } catch (error) {
      if (res.headersSent) {
        res.destroy(error instanceof Error ? error : undefined);
        return;
      }
      next(error);
    }
  }

  static async downloadIntegratedReport(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user?.nidn) {
        sendError(res, 'Akun dosen tidak terhubung dengan NIDN yang valid', 403, 'FORBIDDEN');
        return;
      }
      const report = await DosbingService.getIntegratedReportData(req.user.nidn);
      const doc = createPdfDocument(42);
      const filename = `laporan-bimbingan-ta-${getWibDateSlug()}.pdf`;
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      doc.on('error', (err) => {
        if (res.headersSent) res.destroy(err);
        else next(err);
      });
      doc.pipe(res);

      drawReportHeader(doc, {
        title: 'Laporan Bimbingan & Kartu Bimbingan TA',
        subtitle: `${report.dosen.nama_prodi} • ${report.dosen.fakultas || 'Universitas Dinamika'}`,
        category: 'DOSEN PEMBIMBING TUGAS AKHIR • EWS',
        printedBy: report.dosen.nama,
      });

      drawKeyValueBox(doc, [
        ['Dosen Pembimbing', report.dosen.nama],
        ['NIDN', report.dosen.nidn],
        ['Program Studi', report.dosen.nama_prodi],
        ['Tanggal Laporan', formatTanggalIndonesia()],
      ]);

      drawKpiRow(doc, [
        {
          label: 'Mahasiswa Bimbingan',
          value: report.summary.totalMahasiswa,
          subtext: 'Relasi DOSBING_TA aktif',
          accent: '#1E293B',
        },
        {
          label: 'Total Sesi Bimbingan',
          value: report.summary.totalSesiTercatat,
          subtext: 'Sesi terverifikasi',
          accent: '#0284C7',
        },
        {
          label: 'Memenuhi Min. Sesi',
          value: `${report.summary.memenuhiMinimal}/${report.summary.totalMahasiswa}`,
          subtext: 'Syarat ujian TA (>= 8)',
          accent: '#059669',
        },
        {
          label: 'Macet (> 30 Hari)',
          value: report.summary.macetBimbingan,
          subtext: 'Perlu tindak lanjut',
          accent: report.summary.macetBimbingan > 0 ? UNDIKA_RED : '#059669',
        },
        {
          label: 'Risiko Merah / Kuning',
          value: `${report.summary.distribusi.MERAH} / ${report.summary.distribusi.KUNING}`,
          subtext: `Hijau: ${report.summary.distribusi.HIJAU}`,
          accent: report.summary.distribusi.MERAH > 0 ? UNDIKA_RED : '#D97706',
        },
      ]);

      drawSectionHeading(
        doc,
        'Rekapitulasi Progres Mahasiswa Bimbingan TA',
        `${report.advisees.length} mahasiswa aktif`
      );

      drawTable(
        doc,
        [
          { title: 'No', width: 26, align: 'center' },
          { title: 'Mahasiswa', width: 116 },
          { title: 'Judul Tugas Akhir', width: 151 },
          { title: 'Milestone', width: 62, align: 'center' },
          { title: 'Sesi', width: 54, align: 'center' },
          { title: 'Jeda', width: 44, align: 'center' },
          { title: 'Risiko', width: 58, align: 'center' },
        ],
        report.advisees.map((s: any, idx: number) => [
          String(idx + 1),
          `${s.nama}\n${s.nim} (Angk. ${s.angkatan})`,
          s.judul || '-',
          s.tahap_milestone || '-',
          `${s.bimbingan_terverifikasi}/${s.bimbingan_minimal}`,
          `${s.hari_tanpa_bimbingan} hr`,
          `${s.status_risiko}\n(${s.risk_score})`,
        ]),
        { emptyMessage: 'Tidak ada mahasiswa bimbingan TA aktif.', boldFirstLineColumns: [1] }
      );

      drawSectionHeading(
        doc,
        'Riwayat Tindak Lanjut Konseling TA',
        `${report.counselingTa.length} catatan terbaru`
      );

      drawTable(
        doc,
        [
          { title: 'Tanggal', width: 68 },
          { title: 'Mahasiswa', width: 114 },
          { title: 'Kendala TA', width: 132 },
          { title: 'Rekomendasi Tindak Lanjut', width: 133 },
          { title: 'Target', width: 64 },
        ],
        report.counselingTa.map((c: any) => [
          formatTanggalSingkat(c.tanggal),
          `${c.nama_mahasiswa}\n${c.nim}`,
          c.kendala || '-',
          c.rekomendasi || '-',
          c.target ? formatTanggalSingkat(c.target) : '-',
        ]),
        { emptyMessage: 'Belum ada catatan tindak lanjut konseling TA.', boldFirstLineColumns: [1] }
      );

      drawSignatureBlock(doc, [
        {
          topText: `Surabaya, ${formatTanggalIndonesia()}`,
          roleLabel: 'Dosen Pembimbing Tugas Akhir',
          name: report.dosen.nama,
          idLabel: `NIDN. ${report.dosen.nidn}`,
        },
      ]);

      // Lampiran Terintegrasi: Kartu Bimbingan Tugas Akhir untuk setiap mahasiswa bimbingan aktif
      for (const kartu of report.kartuBimbinganList) {
        renderKartuBimbinganPage(doc, kartu, { addPageFirst: true });
      }

      addPageFooters(doc, `Laporan Bimbingan & Kartu Bimbingan TA • ${report.dosen.nama}`);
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
