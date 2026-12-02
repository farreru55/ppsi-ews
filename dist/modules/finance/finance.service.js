"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.FinanceService = void 0;
const database_1 = require("../../config/database");
class FinanceService {
    /**
     * Mengambil status pelunasan UKT/SPP mahasiswa (BRL-14: privasi keuangan tanpa nominal Rupiah).
     */
    static async getStudentFinanceStatus(nim) {
        const res = await (0, database_1.query)(`SELECT sk.status_ukt, sk.memblokir_pendaftaran,
              s.tahun_ajaran, s.jenis as jenis_semester, sr.waktu_selesai AS waktu_pembaruan
       FROM snapshot_mahasiswa sk
       JOIN scan_run sr ON sk.scan_id = sr.scan_id
       JOIN semester s ON sr.semester_id = s.semester_id
       WHERE sk.nim = $1
       ORDER BY sk.snapshot_id DESC LIMIT 1`, [nim]);
        if (res.rows.length === 0) {
            return {
                status: null,
                memblokirPendaftaran: null,
                keterangan: 'Data status keuangan belum tersedia',
            };
        }
        const row = res.rows[0];
        return {
            status: row.status_ukt,
            memblokirPendaftaran: Boolean(row.memblokir_pendaftaran),
            semester: `${row.tahun_ajaran} (${row.jenis_semester})`,
            tglPembaruan: row.waktu_pembaruan,
        };
    }
}
exports.FinanceService = FinanceService;
