import { query } from '../../config/database';
import { recordAuditLog } from '../../utils/logger.util';
import { RiskService } from '../risk/risk.service';

type CompletionRule = 'bimbingan' | 'sskm' | 'toefl' | 'nilai-e' | 'bebas-pustaka';

interface ActionPlanRecord {
  id: number;
  nim: string;
  judul: string;
  deskripsi: string;
  tag: string;
  tagType: string;
  selesai: boolean;
  bimbinganTerverifikasi: number | null;
  bimbinganMinimal: number | null;
  poinSskm: number | null;
  skorToefl: number | null;
  jumlahNilaiE: number | null;
  bebasPustaka: boolean | null;
}

const getCompletionRule = (title: string): CompletionRule | null => {
  const normalizedTitle = title.toLowerCase();
  if (normalizedTitle.includes('sesi bimbingan') || normalizedTitle.includes('bimbingan terverifikasi')) {
    return 'bimbingan';
  }
  if (normalizedTitle.includes('sskm')) return 'sskm';
  if (normalizedTitle.includes('toefl')) return 'toefl';
  if (normalizedTitle.includes('nilai e')) return 'nilai-e';
  if (normalizedTitle.includes('bebas pustaka')) return 'bebas-pustaka';
  return null;
};

const isRequirementSatisfied = (rule: CompletionRule, plan: ActionPlanRecord): boolean => {
  switch (rule) {
    case 'bimbingan':
      return (plan.bimbinganTerverifikasi ?? 0) >= (plan.bimbinganMinimal ?? 8);
    case 'sskm':
      return (plan.poinSskm ?? 0) >= 100;
    case 'toefl':
      return (plan.skorToefl ?? 0) >= 450;
    case 'nilai-e':
      return plan.jumlahNilaiE === 0;
    case 'bebas-pustaka':
      return Boolean(plan.bebasPustaka);
  }
};

export class ActionPlanService {
  static async getActionPlansByStudent(nim: string) {
    const res = await query<ActionPlanRecord>(
      `SELECT ap.plan_id as id, ap.nim, ap.judul, ap.deskripsi, ap.tag,
              ap.tag_type as "tagType", ap.selesai,
              ta.bimbingan_terverifikasi as "bimbinganTerverifikasi",
              ta.bimbingan_minimal as "bimbinganMinimal",
              m.poin_sskm as "poinSskm",
              m.skor_toefl as "skorToefl",
              m.jml_nilai_e as "jumlahNilaiE",
              m.bebas_pustaka as "bebasPustaka"
       FROM action_plan ap
       JOIN mahasiswa m ON m.nim = ap.nim
       LEFT JOIN tugas_akhir ta ON ta.nim = ap.nim
       WHERE ap.nim = $1
       ORDER BY ap.selesai ASC, ap.plan_id ASC`,
      [nim]
    );
    return res.rows.map((plan) => {
      const rule = getCompletionRule(plan.judul);

      return {
        id: plan.id,
        judul: plan.judul,
        deskripsi: plan.deskripsi,
        tag: plan.tag,
        tagType: plan.tagType,
        selesai: rule ? isRequirementSatisfied(rule, plan) : plan.selesai,
        otomatis: rule !== null,
      };
    });
  }

  static async updateActionPlanStatus(planId: number, status: string, userId?: number) {
    const existing = await query<{ judul: string }>(
      `SELECT judul FROM action_plan WHERE plan_id = $1`,
      [planId]
    );
    if (existing.rows.length === 0) {
      throw Object.assign(new Error('Action plan tidak ditemukan'), { statusCode: 404 });
    }
    if (getCompletionRule(existing.rows[0].judul)) {
      throw Object.assign(
        new Error('Status action plan ini ditentukan otomatis dari data akademik'),
        { statusCode: 409, code: 'ACTION_PLAN_AUTO_MANAGED' }
      );
    }

    const selesai = status === 'SELESAI';
    const res = await query(
      `UPDATE action_plan
       SET selesai = $1,
           tag = CASE WHEN $1 THEN 'Selesai' ELSE 'Segera' END,
           tag_type = CASE WHEN $1 THEN 'success' ELSE 'warning' END
       WHERE plan_id = $2
       RETURNING plan_id as id, nim, judul, deskripsi, tag, tag_type as "tagType", selesai`,
      [selesai, planId]
    );

    const updatedPlan = res.rows[0];

    // Hitung ulang skor risiko agar card atas & pilar ikut ter-update
    await RiskService.runScan('MANUAL', userId);

    await recordAuditLog({
      userId,
      kategori: 'Action Plan',
      aktivitas: `Action plan #${planId} ditandai ${selesai ? 'Selesai' : 'Belum Selesai'}`,
      status: 'Berhasil',
      badgeType: 'success',
    });

    return updatedPlan;
  }
}
