import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { DosbingService } from './dosbing.service';
import { CounselingService } from '../counseling/counseling.service';
import { sendError, sendSuccess } from '../../utils/response.util';

const bimbinganSchema = z.object({
  nim: z.string().min(1),
  tgl_bimbingan: z.string().date(),
  topik: z.string().min(1).max(255),
  catatan: z.string().optional(),
  tahap_milestone: z.string().optional(),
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
}
