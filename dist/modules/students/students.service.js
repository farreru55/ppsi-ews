"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.StudentsService = void 0;
const database_1 = require("../../config/database");
const action_plan_service_1 = require("../action-plans/action-plan.service");
class StudentsService {
    /**
     * Mengambil detail lengkap status risiko mahasiswa untuk Dashboard Mahasiswa.
     * Format output disesuaikan langsung dengan kebutuhan frontend.
     */
    static async getStudentRiskDetails(nim) {
        const mhsRes = await (0, database_1.query)(`SELECT m.*, p.nama_prodi
       FROM mahasiswa m
       JOIN program_studi p ON m.prodi_id = p.prodi_id
       WHERE m.nim = $1`, [nim]);
        if (mhsRes.rows.length === 0) {
            const error = new Error('Mahasiswa tidak ditemukan');
            error.statusCode = 404;
            throw error;
        }
        const m = mhsRes.rows[0];
        // Ambil skor risiko terbaru
        const riskRes = await (0, database_1.query)(`SELECT * FROM risk_score WHERE nim = $1 ORDER BY tgl_hitung DESC LIMIT 1`, [nim]);
        const r = riskRes.rows[0] || {
            skor_ta: 0,
            skor_akademik: 0,
            skor_sskm: 0,
            skor_keuangan: 0,
            skor_total: 0,
            perubahan_skor: 0,
            status: 'HIJAU',
            tgl_hitung: new Date(),
        };
        // Ambil data Tugas Akhir & Milestones
        const taRes = await (0, database_1.query)(`SELECT * FROM tugas_akhir WHERE nim = $1`, [nim]);
        const ta = taRes.rows[0];
        let milestones = [];
        if (ta) {
            const msRes = await (0, database_1.query)(`SELECT urutan as id, tahap, status, durasi, keterangan
         FROM ta_milestone WHERE ta_id = $1 ORDER BY urutan ASC`, [ta.ta_id]);
            milestones = msRes.rows;
        }
        const actionPlans = await action_plan_service_1.ActionPlanService.getActionPlansByStudent(nim);
        const skorTa = Math.round(parseFloat(r.skor_ta || 0));
        const skorAkad = Math.round(parseFloat(r.skor_akademik || 0));
        const skorSskm = Math.round(parseFloat(r.skor_sskm || 0));
        const skorKeu = Math.round(parseFloat(r.skor_keuangan || 0));
        const getLevel = (s) => (s >= 70 ? 'Risiko tinggi' : s >= 40 ? 'Perlu perhatian' : 'Aman');
        const getColor = (s) => (s >= 70 ? '#DC2626' : s >= 40 ? '#F59E0B' : '#10B981');
        const bimbinganVerif = ta?.bimbingan_terverifikasi ?? 0;
        const bimbinganMin = ta?.bimbingan_minimal ?? 8;
        const hariTanpaBimbingan = ta?.hari_tanpa_bimbingan ?? 0;
        const pilar = [
            {
                id: 'ta',
                nama: 'Progres Tugas Akhir',
                bobot: '40%',
                skor: skorTa,
                level: getLevel(skorTa),
                warna: getColor(skorTa),
                detail: ta
                    ? `${bimbinganVerif}/${bimbinganMin} bimbingan terverifikasi, ${hariTanpaBimbingan} hari sejak bimbingan terakhir`
                    : 'Belum ada data Tugas Akhir',
            },
            {
                id: 'akademik',
                nama: 'Akademik',
                bobot: '30%',
                skor: skorAkad,
                level: getLevel(skorAkad),
                warna: getColor(skorAkad),
                detail: `IPK ${m.ipk} | Presensi ${m.presensi_terendah}% / 75% minimal | TOEFL ${m.skor_toefl ?? '-'}`,
            },
            {
                id: 'sskm',
                nama: 'SSKM',
                bobot: '15%',
                skor: skorSskm,
                level: getLevel(skorSskm),
                warna: getColor(skorSskm),
                detail: `${m.poin_sskm} / 100 poin minimum SSKM prodi${m.poin_sskm < 100 ? ` (kurang ${100 - m.poin_sskm} poin)` : ' (Terpenuhi)'}`,
            },
            {
                id: 'keuangan',
                nama: 'Keuangan',
                bobot: '15%',
                skor: skorKeu,
                level: getLevel(skorKeu),
                warna: getColor(skorKeu),
                detail: `Status UKT/SPP: ${m.status_ukt}`,
            },
        ];
        const yudisiumChecklist = [
            {
                item: 'Bebas Nilai E pada Transkrip',
                terpenuhi: m.jml_nilai_e === 0,
                ket: m.jml_nilai_e === 0 ? '0 mata kuliah nilai E' : `${m.jml_nilai_e} mata kuliah nilai E (${m.ket_nilai_e})`,
            },
            {
                item: 'Skor TOEFL Minimum Prodi (>= 450)',
                terpenuhi: (m.skor_toefl || 0) >= 450,
                ket: m.skor_toefl ? `Skor ${m.skor_toefl} ${m.skor_toefl >= 450 ? 'terverifikasi' : '(belum memenuhi)'}` : 'Belum ada skor TOEFL',
            },
            {
                item: 'Minimal 8x Bimbingan Terverifikasi',
                terpenuhi: bimbinganVerif >= bimbinganMin,
                ket: bimbinganVerif >= bimbinganMin ? `${bimbinganVerif} sesi terpenuhi` : `Baru ${bimbinganVerif} dari ${bimbinganMin} sesi`,
            },
            {
                item: 'Poin SSKM Minimum (>= 100 poin)',
                terpenuhi: m.poin_sskm >= 100,
                ket: m.poin_sskm >= 100 ? `${m.poin_sskm} poin terpenuhi` : `Baru ${m.poin_sskm} dari 100 poin`,
            },
            {
                item: 'Bebas Pustaka Perpustakaan',
                terpenuhi: Boolean(m.bebas_pustaka),
                ket: m.bebas_pustaka ? 'Sudah bebas pustaka' : 'Menunggu pasca-sidang',
            },
        ];
        return {
            nim: m.nim,
            nama: m.nama,
            prodi: m.nama_prodi,
            angkatan: m.angkatan,
            semester: m.semester,
            sisaMasaStudi: m.sisa_masa_studi,
            skorTotal: Math.round(parseFloat(r.skor_total || 0)),
            status: r.status,
            perubahanSkor: Math.round(parseFloat(r.perubahan_skor || 0)),
            terakhirDipindai: r.tgl_hitung
                ? new Date(r.tgl_hitung).toLocaleString('id-ID', {
                    day: '2-digit',
                    month: 'short',
                    hour: '2-digit',
                    minute: '2-digit',
                })
                : 'Baru saja',
            pilar,
            milestones,
            bimbinganTerverifikasi: bimbinganVerif,
            bimbinganMinimal: bimbinganMin,
            yudisiumChecklist,
            actionPlans,
        };
    }
    /**
     * Mengambil daftar mahasiswa bimbingan untuk Dosen Wali / Dosbing TA.
     */
    static async getAdviseesAtRisk(nidn, jenis, filters) {
        const limit = filters.limit || 50;
        const offset = filters.offset || 0;
        let whereSql = `WHERE rb.nidn = $1 AND rb.jenis = $2 AND rb.is_aktif = true AND m.status_aktif = true`;
        const params = [nidn, jenis];
        if (filters.status) {
            params.push(filters.status);
            whereSql += ` AND r.status = $${params.length}`;
        }
        if (filters.angkatan) {
            params.push(filters.angkatan);
            whereSql += ` AND m.angkatan = $${params.length}`;
        }
        params.push(limit, offset);
        const sql = `
      SELECT DISTINCT ON (m.nim)
        m.nim,
        m.nama,
        m.angkatan,
        m.presensi_terendah as presensi,
        m.ket_nilai_e as "nilaiE",
        m.status_ukt as "statusUkt",
        m.poin_sskm as sskm,
        COALESCE(ta.hari_tanpa_bimbingan, 0) as "hariTanpaBimbingan",
        COALESCE(r.skor_total, 0) as skor,
        COALESCE(r.status, 'HIJAU') as status,
        COALESCE(r.pemicu_utama, 'Terpantau aman') as "pemicuUtama",
        COALESCE((SELECT MAX(e.hari) FROM escalations e WHERE e.nim = m.nim AND e.ditindaklanjuti = false), 0) as "hariEskalasi"
      FROM relasi_bimbingan rb
      JOIN mahasiswa m ON rb.nim = m.nim
      LEFT JOIN tugas_akhir ta ON m.nim = ta.nim
      LEFT JOIN LATERAL (
        SELECT skor_total, status, pemicu_utama
        FROM risk_score
        WHERE nim = m.nim
        ORDER BY tgl_hitung DESC
        LIMIT 1
      ) r ON true
      ${whereSql}
      ORDER BY m.nim, r.skor_total DESC NULLS LAST
      LIMIT $${params.length - 1} OFFSET $${params.length}
    `;
        const res = await (0, database_1.query)(sql, params);
        return res.rows.map((row) => ({
            ...row,
            skor: Math.round(parseFloat(row.skor || 0)),
            initials: row.nama
                .split(' ')
                .filter(Boolean)
                .slice(0, 2)
                .map((s) => s[0].toUpperCase())
                .join(''),
        }));
    }
}
exports.StudentsService = StudentsService;
