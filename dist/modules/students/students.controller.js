"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.StudentsController = void 0;
const students_service_1 = require("./students.service");
const milestone_service_1 = require("../milestones/milestone.service");
const counseling_service_1 = require("../counseling/counseling.service");
const dosbing_service_1 = require("../dosbing/dosbing.service");
const response_util_1 = require("../../utils/response.util");
const pdf_report_util_1 = require("../../utils/pdf-report.util");
const zod_1 = require("zod");
const getTodayWibDate = () => {
    const nowWib = new Date(Date.now() + 7 * 60 * 60 * 1000);
    return nowWib.toISOString().slice(0, 10);
};
const counselingSchema = zod_1.z
    .object({
    tglKonseling: zod_1.z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Format tanggal konseling tidak valid (YYYY-MM-DD)'),
    target: zod_1.z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Format tanggal target tidak valid (YYYY-MM-DD)').optional().or(zod_1.z.literal('')),
    catatan: zod_1.z.string().trim().min(1, 'Catatan kendala wajib diisi'),
    tindakLanjut: zod_1.z.string().trim().min(1, 'Rekomendasi tindak lanjut wajib diisi'),
})
    .refine((data) => data.tglKonseling <= getTodayWibDate(), {
    message: 'Tanggal pertemuan konseling tidak boleh melebihi hari ini',
    path: ['tglKonseling'],
})
    .refine((data) => !data.target || data.target >= data.tglKonseling, {
    message: 'Tanggal target evaluasi tidak boleh sebelum tanggal pertemuan',
    path: ['target'],
});
class StudentsController {
    static async getMeRisk(req, res, next) {
        try {
            if (!req.user || !req.user.nim) {
                (0, response_util_1.sendError)(res, 'Akun ini tidak terhubung dengan profil mahasiswa', 400, 'BAD_REQUEST');
                return;
            }
            const data = await students_service_1.StudentsService.getStudentRiskDetails(req.user.nim);
            (0, response_util_1.sendSuccess)(res, data, 'Data risiko pribadi berhasil diambil');
        }
        catch (error) {
            next(error);
        }
    }
    static async getAdvisees(req, res, next) {
        try {
            if (!req.user || !req.user.nidn) {
                (0, response_util_1.sendError)(res, 'Akun ini tidak terhubung dengan profil dosen', 400, 'BAD_REQUEST');
                return;
            }
            const status = req.query.status;
            const angkatan = req.query.angkatan ? parseInt(req.query.angkatan, 10) : undefined;
            const page = parseInt(req.query.page || '1', 10);
            const limit = parseInt(req.query.limit || '50', 10);
            const offset = (page - 1) * limit;
            const data = await students_service_1.StudentsService.getAdviseesAtRisk(req.user.nidn, 'DOSEN_WALI', {
                status,
                angkatan,
                limit,
                offset,
            });
            (0, response_util_1.sendSuccess)(res, data, 'Daftar mahasiswa bimbingan berhasil diambil', 200, {
                page,
                limit,
                total: data.length,
                totalPages: 1,
            });
        }
        catch (error) {
            next(error);
        }
    }
    static async getStudentRisk(req, res, next) {
        try {
            const nim = req.params.id;
            const data = await students_service_1.StudentsService.getStudentRiskDetails(nim);
            (0, response_util_1.sendSuccess)(res, data, 'Detail risiko mahasiswa berhasil diambil');
        }
        catch (error) {
            next(error);
        }
    }
    static async getStudentMilestones(req, res, next) {
        try {
            const nim = req.params.id;
            const data = await milestone_service_1.MilestoneService.getStudentMilestones(nim);
            (0, response_util_1.sendSuccess)(res, data, 'Milestone tugas akhir mahasiswa berhasil diambil');
        }
        catch (error) {
            next(error);
        }
    }
    static async createCounseling(req, res, next) {
        try {
            const nim = req.params.id;
            const { tglKonseling, target, catatan, tindakLanjut } = counselingSchema.parse(req.body);
            if (!req.user || !req.user.nidn) {
                (0, response_util_1.sendError)(res, 'Pencatatan konseling hanya dapat dilakukan oleh dosen dengan NIDN valid', 403, 'FORBIDDEN');
                return;
            }
            const created = await counseling_service_1.CounselingService.createCounseling(nim, req.user.nidn, { tglKonseling, target, catatan, tindakLanjut }, req.user.userId, 'AKADEMIK');
            (0, response_util_1.sendSuccess)(res, created, 'Hasil konseling berhasil dicatat', 201);
        }
        catch (error) {
            next(error);
        }
    }
    static async getCounselingLogs(req, res, next) {
        try {
            const user = req.user;
            if (!user) {
                (0, response_util_1.sendError)(res, 'Autentikasi diperlukan', 401, 'UNAUTHORIZED');
                return;
            }
            const nim = req.query.nim;
            let nidn;
            let jenisKonseling;
            if (user.roles.includes('DOSEN_WALI')) {
                if (!user.nidn) {
                    (0, response_util_1.sendError)(res, 'Akun dosen tidak terhubung dengan NIDN yang valid', 403, 'FORBIDDEN');
                    return;
                }
                nidn = user.nidn;
                jenisKonseling = 'AKADEMIK';
            }
            const logs = await counseling_service_1.CounselingService.getCounselingLogs(nim, nidn, jenisKonseling);
            (0, response_util_1.sendSuccess)(res, logs, 'Daftar riwayat konseling berhasil diambil');
        }
        catch (error) {
            next(error);
        }
    }
    static async downloadMyReport(req, res, next) {
        try {
            if (!req.user?.nim) {
                (0, response_util_1.sendError)(res, 'Akun ini tidak terhubung dengan profil mahasiswa', 400, 'BAD_REQUEST');
                return;
            }
            const data = await students_service_1.StudentsService.getStudentReportData(req.user.nim);
            const { riskDetails, kartuBimbingan, dosenWali, dosbingTa, counselingLogs } = data;
            const doc = (0, pdf_report_util_1.createPdfDocument)(42);
            const filename = `laporan-ews-${riskDetails.nim}-${(0, pdf_report_util_1.getWibDateSlug)()}.pdf`;
            res.setHeader('Content-Type', 'application/pdf');
            res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
            doc.on('error', (err) => {
                if (res.headersSent)
                    res.destroy(err);
                else
                    next(err);
            });
            doc.pipe(res);
            (0, pdf_report_util_1.drawReportHeader)(doc, {
                title: 'Laporan Status Kelulusan & Progres EWS',
                subtitle: `${riskDetails.prodi} • Angkatan ${riskDetails.angkatan}`,
                category: 'LAPORAN PRIBADI MAHASISWA • EWS',
                printedBy: `${riskDetails.nama} (${riskDetails.nim})`,
            });
            (0, pdf_report_util_1.drawKeyValueBox)(doc, [
                ['Nama Mahasiswa', riskDetails.nama],
                ['NIM', riskDetails.nim],
                ['Program Studi', riskDetails.prodi],
                ['Angkatan / Semester', `${riskDetails.angkatan} / Semester ${riskDetails.semester} (Sisa ${riskDetails.sisaMasaStudi} sem)`],
                ['Dosen Wali', dosenWali],
                ['Dosen Pembimbing TA', dosbingTa],
                ['Judul Tugas Akhir', kartuBimbingan.judulTa],
                ['Pemicu Utama', riskDetails.pemicuUtama],
            ]);
            const statusColor = riskDetails.status === 'MERAH'
                ? pdf_report_util_1.UNDIKA_RED
                : riskDetails.status === 'KUNING'
                    ? '#D97706'
                    : riskDetails.status === 'BELUM_DIPINDAI'
                        ? '#64748B'
                        : '#059669';
            const yudisiumDone = riskDetails.yudisiumChecklist.filter((i) => i.terpenuhi).length;
            const planDone = riskDetails.actionPlans.filter((p) => p.selesai).length;
            (0, pdf_report_util_1.drawKpiRow)(doc, [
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
            (0, pdf_report_util_1.drawSectionHeading)(doc, 'Rincian 4 Pilar Risiko Kelulusan', `Dipindai: ${riskDetails.terakhirDipindai}`);
            (0, pdf_report_util_1.drawTable)(doc, [
                { title: 'Pilar Risiko', width: 116 },
                { title: 'Bobot', width: 46, align: 'center' },
                { title: 'Skor', width: 44, align: 'center' },
                { title: 'Kategori', width: 82, align: 'center' },
                { title: 'Keterangan & Indikator (BRL-14)', width: 223 },
            ], riskDetails.pilar.map((p) => [
                p.nama,
                p.bobot,
                String(p.skor),
                p.level,
                p.detail,
            ]), { boldFirstLineColumns: [0] });
            (0, pdf_report_util_1.drawSectionHeading)(doc, 'Progres Milestone Tugas Akhir (6 Tahap)');
            (0, pdf_report_util_1.drawTable)(doc, [
                { title: 'No', width: 30, align: 'center' },
                { title: 'Tahap Milestone', width: 98 },
                { title: 'Status', width: 78, align: 'center' },
                { title: 'Durasi', width: 68, align: 'center' },
                { title: 'Keterangan', width: 237 },
            ], riskDetails.milestones.map((m) => [
                String(m.id),
                m.tahap,
                m.status,
                m.durasi || '-',
                m.keterangan || '-',
            ]), { emptyMessage: 'Belum ada data milestone Tugas Akhir.', boldFirstLineColumns: [1] });
            (0, pdf_report_util_1.drawSectionHeading)(doc, 'Checklist Prasyarat Kelulusan & Yudisium');
            (0, pdf_report_util_1.drawTable)(doc, [
                { title: 'Prasyarat Kelulusan', width: 195 },
                { title: 'Status', width: 86, align: 'center' },
                { title: 'Keterangan Verifikasi', width: 230 },
            ], riskDetails.yudisiumChecklist.map((s) => [
                s.item,
                s.terpenuhi ? 'TERPENUHI' : 'BELUM',
                s.ket,
            ]), { boldFirstLineColumns: [0] });
            (0, pdf_report_util_1.drawSectionHeading)(doc, 'Action Plan Perbaikan');
            (0, pdf_report_util_1.drawTable)(doc, [
                { title: 'Rencana Tindak Lanjut', width: 148 },
                { title: 'Deskripsi', width: 217 },
                { title: 'Prioritas / Tag', width: 78, align: 'center' },
                { title: 'Status', width: 68, align: 'center' },
            ], riskDetails.actionPlans.map((p) => [
                p.judul,
                p.deskripsi,
                p.tag || '-',
                p.selesai ? 'SELESAI' : 'PROSES',
            ]), { emptyMessage: 'Belum ada item Action Plan.', boldFirstLineColumns: [0] });
            (0, pdf_report_util_1.drawSectionHeading)(doc, 'Riwayat Konseling Akademik & TA');
            (0, pdf_report_util_1.drawTable)(doc, [
                { title: 'Tanggal', width: 68 },
                { title: 'Jenis / Dosen', width: 115 },
                { title: 'Kendala', width: 132 },
                { title: 'Rekomendasi', width: 132 },
                { title: 'Target', width: 64 },
            ], counselingLogs.map((c) => [
                (0, pdf_report_util_1.formatTanggalSingkat)(c.tanggal),
                `${c.jenis_konseling}\n${c.nama_dosen || '-'}`,
                c.kendala || '-',
                c.rekomendasi || '-',
                c.target ? (0, pdf_report_util_1.formatTanggalSingkat)(c.target) : '-',
            ]), { emptyMessage: 'Belum ada catatan konseling akademik atau TA.', boldFirstLineColumns: [1] });
            // Lampiran Terintegrasi: Kartu Bimbingan Tugas Akhir Mahasiswa
            (0, pdf_report_util_1.renderKartuBimbinganPage)(doc, kartuBimbingan, { addPageFirst: true });
            (0, pdf_report_util_1.addPageFooters)(doc, `Laporan Status Kelulusan EWS • ${riskDetails.nim} - ${riskDetails.nama}`);
            doc.end();
        }
        catch (error) {
            if (res.headersSent) {
                res.destroy(error instanceof Error ? error : undefined);
                return;
            }
            next(error);
        }
    }
    static async downloadMyKartuBimbingan(req, res, next) {
        try {
            if (!req.user?.nim) {
                (0, response_util_1.sendError)(res, 'Akun ini tidak terhubung dengan profil mahasiswa', 400, 'BAD_REQUEST');
                return;
            }
            const data = await dosbing_service_1.DosbingService.getKartuBimbinganData(req.user.nim);
            const doc = (0, pdf_report_util_1.createPdfDocument)(42);
            const filename = `kartu-bimbingan-ta-${data.nim}-${(0, pdf_report_util_1.getWibDateSlug)()}.pdf`;
            res.setHeader('Content-Type', 'application/pdf');
            res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
            doc.on('error', (err) => {
                if (res.headersSent)
                    res.destroy(err);
                else
                    next(err);
            });
            doc.pipe(res);
            (0, pdf_report_util_1.renderKartuBimbinganPage)(doc, data);
            (0, pdf_report_util_1.addPageFooters)(doc, `Kartu Bimbingan Tugas Akhir • ${data.nim} - ${data.nama}`);
            doc.end();
        }
        catch (error) {
            if (res.headersSent) {
                res.destroy(error instanceof Error ? error : undefined);
                return;
            }
            next(error);
        }
    }
}
exports.StudentsController = StudentsController;
