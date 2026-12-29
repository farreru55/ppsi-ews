import { Request, Response, NextFunction } from 'express';
import { StudentsService } from './students.service';
import { MilestoneService } from '../milestones/milestone.service';
import { CounselingService } from '../counseling/counseling.service';
import { DosbingService } from '../dosbing/dosbing.service';
import { sendSuccess, sendError } from '../../utils/response.util';
import {
  UNDIKA_RED,
  addPageFooters,
  createPdfDocument,
  drawKeyValueBox,
  drawKpiRow,
  drawReportHeader,
  drawSectionHeading,
  drawTable,
  formatTanggalSingkat,
  getWibDateSlug,
  renderKartuBimbinganPage,
} from '../../utils/pdf-report.util';
import { z } from 'zod';

const getTodayWibDate = () => {
  const nowWib = new Date(Date.now() + 7 * 60 * 60 * 1000);
  return nowWib.toISOString().slice(0, 10);
};

const counselingSchema = z
  .object({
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

export class StudentsController {
  static async getMeRisk(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user || !req.user.nim) {
        sendError(res, 'Akun ini tidak terhubung dengan profil mahasiswa', 400, 'BAD_REQUEST');
        return;
      }
      const data = await StudentsService.getStudentRiskDetails(req.user.nim);
      sendSuccess(res, data, 'Data risiko pribadi berhasil diambil');
    } catch (error) {
      next(error);
    }
  }

  static async getAdvisees(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user || !req.user.nidn) {
        sendError(res, 'Akun ini tidak terhubung dengan profil dosen', 400, 'BAD_REQUEST');
        return;
      }

      const status = req.query.status as string;
      const angkatan = req.query.angkatan ? parseInt(req.query.angkatan as string, 10) : undefined;
      const page = parseInt((req.query.page as string) || '1', 10);
      const limit = parseInt((req.query.limit as string) || '50', 10);
      const offset = (page - 1) * limit;

      const data = await StudentsService.getAdviseesAtRisk(req.user.nidn, 'DOSEN_WALI', {
        status,
        angkatan,
        limit,
        offset,
      });

      sendSuccess(res, data, 'Daftar mahasiswa bimbingan berhasil diambil', 200, {
        page,
        limit,
        total: data.length,
        totalPages: 1,
      });
    } catch (error) {
      next(error);
    }
  }

  static async getStudentRisk(req: Request, res: Response, next: NextFunction) {
    try {
      const nim = req.params.id;
      const data = await StudentsService.getStudentRiskDetails(nim);
      sendSuccess(res, data, 'Detail risiko mahasiswa berhasil diambil');
    } catch (error) {
      next(error);
    }
  }

  static async getStudentMilestones(req: Request, res: Response, next: NextFunction) {
    try {
      const nim = req.params.id;
      const data = await MilestoneService.getStudentMilestones(nim);
      sendSuccess(res, data, 'Milestone tugas akhir mahasiswa berhasil diambil');
    } catch (error) {
      next(error);
    }
  }

  static async createCounseling(req: Request, res: Response, next: NextFunction) {
    try {
      const nim = req.params.id;
      const { tglKonseling, target, catatan, tindakLanjut } = counselingSchema.parse(req.body);

      if (!req.user || !req.user.nidn) {
        sendError(res, 'Pencatatan konseling hanya dapat dilakukan oleh dosen dengan NIDN valid', 403, 'FORBIDDEN');
        return;
      }

      const created = await CounselingService.createCounseling(
        nim,
        req.user.nidn,
        { tglKonseling, target, catatan, tindakLanjut },
        req.user.userId,
        'AKADEMIK'
      );

      sendSuccess(res, created, 'Hasil konseling berhasil dicatat', 201);
    } catch (error) {
      next(error);
    }
  }

  static async getCounselingLogs(req: Request, res: Response, next: NextFunction) {
    try {
      const user = req.user;
      if (!user) {
        sendError(res, 'Autentikasi diperlukan', 401, 'UNAUTHORIZED');
        return;
      }

      const nim = req.query.nim as string | undefined;
      let nidn: string | undefined;
      let jenisKonseling: 'AKADEMIK' | 'TA' | undefined;

      if (user.roles.includes('DOSEN_WALI')) {
        if (!user.nidn) {
          sendError(res, 'Akun dosen tidak terhubung dengan NIDN yang valid', 403, 'FORBIDDEN');
          return;
        }
        nidn = user.nidn;
        jenisKonseling = 'AKADEMIK';
      }

      const logs = await CounselingService.getCounselingLogs(nim, nidn, jenisKonseling);
      sendSuccess(res, logs, 'Daftar riwayat konseling berhasil diambil');
    } catch (error) {
      next(error);
    }
  }

  static async downloadMyReport(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user?.nim) {
        sendError(res, 'Akun ini tidak terhubung dengan profil mahasiswa', 400, 'BAD_REQUEST');
        return;
      }

      const data = await StudentsService.getStudentReportData(req.user.nim);
      const { riskDetails, kartuBimbingan, dosenWali, dosbingTa, counselingLogs } = data;
      const doc = createPdfDocument(42);
      const filename = `laporan-ews-${riskDetails.nim}-${getWibDateSlug()}.pdf`;
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      doc.on('error', (err) => {
        if (res.headersSent) res.destroy(err);
        else next(err);
      });
      doc.pipe(res);

      drawReportHeader(doc, {
        title: 'Laporan Status Kelulusan & Progres EWS',
        subtitle: `${riskDetails.prodi} • Angkatan ${riskDetails.angkatan}`,
        category: 'LAPORAN PRIBADI MAHASISWA • EWS',
        printedBy: `${riskDetails.nama} (${riskDetails.nim})`,
      });

      drawKeyValueBox(doc, [
        ['Nama Mahasiswa', riskDetails.nama],
        ['NIM', riskDetails.nim],
        ['Program Studi', riskDetails.prodi],
        ['Angkatan / Semester', `${riskDetails.angkatan} / Semester ${riskDetails.semester} (Sisa ${riskDetails.sisaMasaStudi} sem)`],
        ['Dosen Wali', dosenWali],
        ['Dosen Pembimbing TA', dosbingTa],
        ['Judul Tugas Akhir', kartuBimbingan.judulTa],
        ['Pemicu Utama', riskDetails.pemicuUtama],
      ]);

      const statusColor =
        riskDetails.status === 'MERAH'
          ? UNDIKA_RED
          : riskDetails.status === 'KUNING'
          ? '#D97706'
          : riskDetails.status === 'BELUM_DIPINDAI'
          ? '#64748B'
          : '#059669';

      const yudisiumDone = riskDetails.yudisiumChecklist.filter((i: any) => i.terpenuhi).length;
      const planDone = riskDetails.actionPlans.filter((p: any) => p.selesai).length;

      drawKpiRow(doc, [
        {
          label: 'Skor Risiko EWS',
          value: `${riskDetails.skorTotal} / 100`,
          subtext: riskDetails.belumDipindai ? 'Belum dipindai' : `Status: ${riskDetails.status}`,
          accent: statusColor,
        },
        {
          label: 'Bimbingan TA',
          value: `${riskDetails.bimbinganTerverifikasi} / ${riskDetails.bimbinganMinimal}`,
          subtext: riskDetails.bimbinganTerverifikasi >= riskDetails.bimbinganMinimal ? 'Memenuhi syarat' : 'Perlu dilengkapi',
          accent: riskDetails.bimbinganTerverifikasi >= riskDetails.bimbinganMinimal ? '#059669' : '#D97706',
        },
        {
          label: 'Prasyarat Yudisium',
          value: `${yudisiumDone} / ${riskDetails.yudisiumChecklist.length}`,
          subtext: 'Syarat terpenuhi',
          accent: yudisiumDone === riskDetails.yudisiumChecklist.length ? '#059669' : '#0284C7',
        },
        {
          label: 'Action Plan',
          value: `${planDone} / ${riskDetails.actionPlans.length}`,
          subtext: 'Rekomendasi selesai',
          accent: '#1E293B',
        },
      ]);

      drawSectionHeading(doc, 'Rincian 4 Pilar Risiko Kelulusan', `Dipindai: ${riskDetails.terakhirDipindai}`);
      drawTable(
        doc,
        [
          { title: 'Pilar Risiko', width: 116 },
          { title: 'Bobot', width: 46, align: 'center' },
          { title: 'Skor', width: 44, align: 'center' },
          { title: 'Kategori', width: 82, align: 'center' },
          { title: 'Keterangan & Indikator (BRL-14)', width: 223 },
        ],
        riskDetails.pilar.map((p: any) => [
          p.nama,
          p.bobot,
          String(p.skor),
          p.level,
          p.detail,
        ]),
        { boldFirstLineColumns: [0] }
      );

      drawSectionHeading(doc, 'Progres Milestone Tugas Akhir (6 Tahap)');
      drawTable(
        doc,
        [
          { title: 'No', width: 30, align: 'center' },
          { title: 'Tahap Milestone', width: 98 },
          { title: 'Status', width: 78, align: 'center' },
          { title: 'Durasi', width: 68, align: 'center' },
          { title: 'Keterangan', width: 237 },
        ],
        riskDetails.milestones.map((m: any) => [
          String(m.id),
          m.tahap,
          m.status,
          m.durasi || '-',
          m.keterangan || '-',
        ]),
        { emptyMessage: 'Belum ada data milestone Tugas Akhir.', boldFirstLineColumns: [1] }
      );

      drawSectionHeading(doc, 'Checklist Prasyarat Kelulusan & Yudisium');
      drawTable(
        doc,
        [
          { title: 'Prasyarat Kelulusan', width: 195 },
          { title: 'Status', width: 86, align: 'center' },
          { title: 'Keterangan Verifikasi', width: 230 },
        ],
        riskDetails.yudisiumChecklist.map((s: any) => [
          s.item,
          s.terpenuhi ? 'TERPENUHI' : 'BELUM',
          s.ket,
        ]),
        { boldFirstLineColumns: [0] }
      );

      drawSectionHeading(doc, 'Action Plan Perbaikan');
      drawTable(
        doc,
        [
          { title: 'Rencana Tindak Lanjut', width: 148 },
          { title: 'Deskripsi', width: 217 },
          { title: 'Prioritas / Tag', width: 78, align: 'center' },
          { title: 'Status', width: 68, align: 'center' },
        ],
        riskDetails.actionPlans.map((p: any) => [
          p.judul,
          p.deskripsi,
          p.tag || '-',
          p.selesai ? 'SELESAI' : 'PROSES',
        ]),
        { emptyMessage: 'Belum ada item Action Plan.', boldFirstLineColumns: [0] }
      );

      drawSectionHeading(doc, 'Riwayat Konseling Akademik & TA');
      drawTable(
        doc,
        [
          { title: 'Tanggal', width: 68 },
          { title: 'Jenis / Dosen', width: 115 },
          { title: 'Kendala', width: 132 },
          { title: 'Rekomendasi', width: 132 },
          { title: 'Target', width: 64 },
        ],
        counselingLogs.map((c: any) => [
          formatTanggalSingkat(c.tanggal),
          `${c.jenis_konseling}\n${c.nama_dosen || '-'}`,
          c.kendala || '-',
          c.rekomendasi || '-',
          c.target ? formatTanggalSingkat(c.target) : '-',
        ]),
        { emptyMessage: 'Belum ada catatan konseling akademik atau TA.', boldFirstLineColumns: [1] }
      );

      // Lampiran Terintegrasi: Kartu Bimbingan Tugas Akhir Mahasiswa
      renderKartuBimbinganPage(doc, kartuBimbingan, { addPageFirst: true });

      addPageFooters(doc, `Laporan Status Kelulusan EWS • ${riskDetails.nim} - ${riskDetails.nama}`);
      doc.end();
    } catch (error) {
      if (res.headersSent) {
        res.destroy(error instanceof Error ? error : undefined);
        return;
      }
      next(error);
    }
  }

  static async downloadMyKartuBimbingan(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user?.nim) {
        sendError(res, 'Akun ini tidak terhubung dengan profil mahasiswa', 400, 'BAD_REQUEST');
        return;
      }

      const data = await DosbingService.getKartuBimbinganData(req.user.nim);
      const doc = createPdfDocument(42);
      const filename = `kartu-bimbingan-ta-${data.nim}-${getWibDateSlug()}.pdf`;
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
}
