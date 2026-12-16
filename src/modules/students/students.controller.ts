import { Request, Response, NextFunction } from 'express';
import { StudentsService } from './students.service';
import { MilestoneService } from '../milestones/milestone.service';
import { CounselingService } from '../counseling/counseling.service';
import { sendSuccess, sendError } from '../../utils/response.util';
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
}
