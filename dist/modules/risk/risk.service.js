"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RiskService = void 0;
const database_1 = require("../../config/database");
const logger_util_1 = require("../../utils/logger.util");
class RiskService {
    /**
     * Menjalankan pemindaian risiko untuk seluruh mahasiswa aktif berdasarkan config_rule.
     */
    static async runScan(jenis = 'MANUAL', userId) {
        const scanRes = await (0, database_1.query)(`INSERT INTO scan_run (jenis, waktu_mulai, status) VALUES ($1, NOW(), 'BERJALAN') RETURNING scan_id`, [jenis]);
        const scanId = scanRes.rows[0].scan_id;
        // Ambil bobot & threshold dari config_rule
        const cfgRes = await (0, database_1.query)(`SELECT parameter, nilai FROM config_rule`);
        const cfg = {
            BOBOT_TA: 40,
            BOBOT_AKADEMIK: 30,
            BOBOT_SSKM: 15,
            BOBOT_KEUANGAN: 15,
            BATAS_KUNING: 40,
            BATAS_MERAH: 70,
        };
        for (const row of cfgRes.rows) {
            cfg[row.parameter] = parseFloat(row.nilai);
        }
        const mhsRes = await (0, database_1.query)(`
      SELECT m.*, ta.hari_tanpa_bimbingan, ta.jml_perpanjangan, ta.bimbingan_terverifikasi
      FROM mahasiswa m
      LEFT JOIN tugas_akhir ta ON m.nim = ta.nim
      WHERE m.status_aktif = true
    `);
        for (const m of mhsRes.rows) {
            // 1. Skor TA (0-100)
            let skorTa = 0;
            const hariMacet = m.hari_tanpa_bimbingan || 0;
            if (hariMacet > 40)
                skorTa += 60;
            else if (hariMacet > 30)
                skorTa += 45;
            else if (hariMacet > 14)
                skorTa += 20;
            if ((m.jml_perpanjangan || 0) >= 2)
                skorTa += 30;
            else if ((m.jml_perpanjangan || 0) === 1)
                skorTa += 15;
            if ((m.bimbingan_terverifikasi || 0) < 4)
                skorTa += 15;
            skorTa = Math.min(100, skorTa);
            // 2. Skor Akademik (0-100)
            let skorAkad = 0;
            if (m.presensi_terendah < 75)
                skorAkad += 45;
            if (m.jml_nilai_e > 0)
                skorAkad += 35;
            if (parseFloat(m.ipk) < 2.75)
                skorAkad += 25;
            if ((m.skor_toefl || 0) < 450)
                skorAkad += 15;
            skorAkad = Math.min(100, skorAkad);
            // 3. Skor SSKM (0-100)
            let skorSskm = 0;
            if (m.poin_sskm < 100) {
                skorSskm = Math.min(100, Math.round(((100 - m.poin_sskm) / 100) * 100 * 1.5));
            }
            // 4. Skor Keuangan (0-100)
            const skorKeu = m.status_ukt === 'MENUNGGAK' ? (m.memblokir_pendaftaran ? 100 : 75) : 0;
            // Hitung total berbobot
            const totalBobot = cfg.BOBOT_TA + cfg.BOBOT_AKADEMIK + cfg.BOBOT_SSKM + cfg.BOBOT_KEUANGAN || 100;
            const skorTotal = Math.min(100, Math.round((skorTa * cfg.BOBOT_TA +
                skorAkad * cfg.BOBOT_AKADEMIK +
                skorSskm * cfg.BOBOT_SSKM +
                skorKeu * cfg.BOBOT_KEUANGAN) /
                totalBobot));
            let status = 'HIJAU';
            if (skorTotal >= cfg.BATAS_MERAH || m.memblokir_pendaftaran || m.sisa_masa_studi <= 1) {
                status = 'MERAH';
            }
            else if (skorTotal >= cfg.BATAS_KUNING) {
                status = 'KUNING';
            }
            // Ambil skor sebelumnya untuk perubahan_skor
            const prevRes = await (0, database_1.query)(`SELECT skor_total FROM risk_score WHERE nim = $1 ORDER BY tgl_hitung DESC LIMIT 1`, [m.nim]);
            const prevSkor = prevRes.rows[0] ? parseFloat(prevRes.rows[0].skor_total) : skorTotal;
            const perubahanSkor = skorTotal - prevSkor;
            // Tentukan pemicu utama
            const pemicuList = [];
            if (m.presensi_terendah < 75)
                pemicuList.push(`Presensi ${m.presensi_terendah}%`);
            if (hariMacet > 30)
                pemicuList.push(`Bimbingan macet ${hariMacet} hari`);
            if (m.jml_nilai_e > 0)
                pemicuList.push(`${m.jml_nilai_e} Nilai E`);
            if (m.status_ukt === 'MENUNGGAK')
                pemicuList.push('Tunggakan UKT');
            if (m.poin_sskm < 100)
                pemicuList.push(`SSKM ${m.poin_sskm}/100`);
            const pemicuUtama = pemicuList.length > 0 ? pemicuList.join(' & ') : 'Terpantau aman';
            await (0, database_1.query)(`INSERT INTO risk_score (scan_id, nim, skor_ta, skor_akademik, skor_sskm, skor_keuangan, skor_total, perubahan_skor, status, pemicu_utama, tgl_hitung)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, NOW())`, [scanId, m.nim, skorTa, skorAkad, skorSskm, skorKeu, skorTotal, perubahanSkor, status, pemicuUtama]);
        }
        await (0, database_1.query)(`UPDATE scan_run SET status = 'SELESAI', waktu_selesai = NOW(), jml_mahasiswa = $1 WHERE scan_id = $2`, [mhsRes.rows.length, scanId]);
        await (0, logger_util_1.recordAuditLog)({
            userId,
            kategori: 'Pemindaian',
            aktivitas: `Pemindaian risiko (${jenis}) selesai • ${mhsRes.rows.length} mahasiswa diproses`,
            kanal: userId ? 'Panel Sekretaris Pimpinan' : 'Scheduler',
            status: 'Berhasil',
            badgeType: 'success',
        });
        return {
            scanId,
            jenis,
            totalMahasiswa: mhsRes.rows.length,
            status: 'SELESAI',
        };
    }
}
exports.RiskService = RiskService;
