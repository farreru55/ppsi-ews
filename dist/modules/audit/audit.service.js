"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuditService = void 0;
const database_1 = require("../../config/database");
const environment_1 = require("../../config/environment");
const CONFIG_LABELS = {
    BOBOT_TA: { nama: 'Bobot Pilar Progres Tugas Akhir', satuan: '%' },
    BOBOT_AKADEMIK: { nama: 'Bobot Pilar Akademik', satuan: '%' },
    BOBOT_SSKM: { nama: 'Bobot Pilar SSKM', satuan: '%' },
    BOBOT_KEUANGAN: { nama: 'Bobot Pilar Keuangan', satuan: '%' },
    BATAS_KUNING: { nama: 'Ambang Batas Status Kuning (Waspada)', satuan: 'poin' },
    BATAS_MERAH: { nama: 'Ambang Batas Status Merah (Red Alert)', satuan: 'poin' },
    JADWAL_SCAN: { nama: 'Jadwal Pemindaian Otomatis', satuan: '' },
    N_HARI: { nama: 'Batas Respons Awal Dosen Wali (N)', satuan: 'hari' },
    M_HARI: { nama: 'Batas Eskalasi Lanjutan Kaprodi (M)', satuan: 'hari' },
};
const JADWAL_SCAN_LABELS = {
    1: 'Tengah & akhir semester',
    2: 'Setiap bulan (tanggal 1)',
    3: 'Mingguan (Senin 02.00 WIB)',
};
class AuditService {
    static async getAuditLogs(limit = 50, offset = 0) {
        const res = await (0, database_1.query)(`SELECT audit_id, username, kategori, aktivitas, kanal, status, badge_type, waktu
       FROM audit_log
       ORDER BY audit_id DESC
       LIMIT $1 OFFSET $2`, [limit, offset]);
        const rows = res.rows.map((a) => ({
            id: `AUD-${a.audit_id}`,
            waktu: new Date(a.waktu).toLocaleString('id-ID', {
                day: '2-digit',
                month: 'short',
                hour: '2-digit',
                minute: '2-digit',
            }),
            kategori: a.kategori,
            aktivitas: a.aktivitas,
            kanal: a.kanal || a.username || 'Sistem',
            status: a.status,
            badgeType: a.badge_type || 'success',
        }));
        return { data: rows, total: rows.length };
    }
    static async getSystemHealth() {
        // 1. Background Scanner dari tabel scan_run
        const scanRes = await (0, database_1.query)(`SELECT status, jml_mahasiswa, waktu_selesai, waktu_mulai
       FROM scan_run
       ORDER BY scan_id DESC
       LIMIT 1`);
        const lastScan = scanRes.rows[0];
        let scanner = {
            status: 'Siap',
            detail: 'Belum ada riwayat pemindaian',
            level: 'success',
        };
        if (lastScan) {
            if (lastScan.status === 'SELESAI') {
                scanner = {
                    status: 'Online',
                    detail: `Terakhir: ${lastScan.jml_mahasiswa || 0} mahasiswa dipindai`,
                    level: 'success',
                };
            }
            else if (lastScan.status === 'BERJALAN') {
                scanner = {
                    status: 'Berjalan',
                    detail: 'Sedang memindai mahasiswa...',
                    level: 'warning',
                };
            }
            else {
                scanner = {
                    status: 'Gangguan',
                    detail: 'Pemindaian terakhir gagal',
                    level: 'danger',
                };
            }
        }
        // 2. Statistik pengiriman dari notification_log (aman jika tabel belum ada)
        let waTotal = 0;
        let waSent = 0;
        let emailTotal = 0;
        let emailSent = 0;
        try {
            const notifRes = await (0, database_1.query)(`
        SELECT
          COUNT(*) FILTER (WHERE kanal = 'WHATSAPP') AS wa_total,
          COUNT(*) FILTER (WHERE kanal = 'WHATSAPP' AND status_kirim = 'TERKIRIM') AS wa_sent,
          COUNT(*) FILTER (WHERE kanal = 'EMAIL') AS email_total,
          COUNT(*) FILTER (WHERE kanal = 'EMAIL' AND status_kirim IN ('TERKIRIM', 'FALLBACK_EMAIL_SENT')) AS email_sent
        FROM notification_log
      `);
            const n = notifRes.rows[0];
            waTotal = parseInt(n?.wa_total || '0', 10);
            waSent = parseInt(n?.wa_sent || '0', 10);
            emailTotal = parseInt(n?.email_total || '0', 10);
            emailSent = parseInt(n?.email_sent || '0', 10);
        }
        catch {
            // Tabel notification_log belum termigrasi
        }
        // 3. WhatsApp API status (Fonnte)
        const waConfigured = Boolean(environment_1.env.WHATSAPP_API_TOKEN &&
            environment_1.env.WHATSAPP_API_TOKEN !== 'your_whatsapp_token');
        let whatsapp;
        if (!waConfigured) {
            whatsapp = {
                status: 'Nonaktif',
                detail: 'Token WhatsApp belum diatur',
                level: 'warning',
            };
        }
        else if (waTotal > 0) {
            const pct = Number(((waSent / waTotal) * 100).toFixed(1));
            whatsapp = {
                status: pct >= 80 ? 'Sehat' : 'Perlu Cek',
                detail: `${pct}% terkirim (${waSent}/${waTotal})`,
                level: pct >= 80 ? 'success' : 'warning',
            };
        }
        else {
            whatsapp = {
                status: 'Siap',
                detail: 'Terkonfigurasi • 0 pengiriman',
                level: 'success',
            };
        }
        // 4. Email API (SMTP) status
        const emailConfigured = Boolean(environment_1.env.SMTP_HOST && environment_1.env.SMTP_USER && environment_1.env.SMTP_PASS && environment_1.env.SMTP_FROM);
        let email;
        if (!emailConfigured) {
            email = {
                status: 'Nonaktif',
                detail: 'Konfigurasi SMTP belum lengkap',
                level: 'warning',
            };
        }
        else if (emailTotal > 0) {
            const pct = Number(((emailSent / emailTotal) * 100).toFixed(1));
            email = {
                status: pct >= 80 ? 'Sehat' : 'Gangguan',
                detail: `${pct}% terkirim • Failover aktif (${emailSent}/${emailTotal})`,
                level: pct >= 80 ? 'success' : 'danger',
            };
        }
        else {
            email = {
                status: 'Siap',
                detail: `Failover aktif • ${environment_1.env.SMTP_HOST}`,
                level: 'success',
            };
        }
        return { scanner, whatsapp, email };
    }
    static async getGovernanceReportData() {
        const [health, configRes, scansRes, prodiSummaryRes, auditCatRes, auditTotalRes, recentAudit,] = await Promise.all([
            this.getSystemHealth(),
            (0, database_1.query)(`SELECT parameter, nilai, updated_at FROM config_rule ORDER BY config_id ASC`),
            (0, database_1.query)(`SELECT scan_id, jenis, waktu_mulai, waktu_selesai, status, jml_mahasiswa
         FROM scan_run
         ORDER BY scan_id DESC
         LIMIT 10`),
            (0, database_1.query)(`SELECT p.kode_prodi, p.nama_prodi,
                COUNT(m.nim)::int AS total,
                COUNT(m.nim) FILTER (WHERE COALESCE(r.status, 'HIJAU') = 'HIJAU')::int AS hijau,
                COUNT(m.nim) FILTER (WHERE r.status = 'KUNING')::int AS kuning,
                COUNT(m.nim) FILTER (WHERE r.status = 'MERAH')::int AS merah,
                (
                  SELECT COUNT(*)::int
                  FROM escalations e
                  JOIN mahasiswa em ON em.nim = e.nim
                  LEFT JOIN LATERAL (
                    SELECT status FROM risk_score WHERE nim = em.nim ORDER BY tgl_hitung DESC LIMIT 1
                  ) er ON TRUE
                  WHERE em.prodi_id = p.prodi_id
                    AND e.ditindaklanjuti = FALSE
                    AND COALESCE(er.status, 'HIJAU') IN ('MERAH', 'KUNING')
                ) AS eskalasi_aktif
         FROM program_studi p
         LEFT JOIN mahasiswa m ON m.prodi_id = p.prodi_id AND m.status_aktif = TRUE
         LEFT JOIN LATERAL (
           SELECT status FROM risk_score WHERE nim = m.nim ORDER BY tgl_hitung DESC LIMIT 1
         ) r ON TRUE
         GROUP BY p.prodi_id, p.kode_prodi, p.nama_prodi
         ORDER BY p.prodi_id ASC`),
            (0, database_1.query)(`SELECT kategori, COUNT(*)::int AS jumlah
         FROM audit_log
         GROUP BY kategori
         ORDER BY jumlah DESC, kategori ASC`),
            (0, database_1.query)(`SELECT COUNT(*)::int AS total FROM audit_log`),
            this.getAuditLogs(40, 0),
        ]);
        const configRules = configRes.rows.map((r) => {
            const meta = CONFIG_LABELS[r.parameter] || { nama: r.parameter, satuan: '' };
            const numericVal = Number(r.nilai);
            const formattedVal = r.parameter === 'JADWAL_SCAN'
                ? JADWAL_SCAN_LABELS[Math.round(numericVal)] || String(numericVal)
                : `${numericVal}${meta.satuan ? ` ${meta.satuan}` : ''}`;
            return {
                parameter: r.parameter,
                nama: meta.nama,
                nilai: formattedVal,
                updatedAt: r.updated_at,
            };
        });
        const prodiSummary = prodiSummaryRes.rows.map((p) => {
            const total = Number(p.total || 0);
            const hijau = Number(p.hijau || 0);
            return {
                kodeProdi: p.kode_prodi,
                namaProdi: p.nama_prodi,
                total,
                hijau,
                kuning: Number(p.kuning || 0),
                merah: Number(p.merah || 0),
                eskalasiAktif: Number(p.eskalasi_aktif || 0),
                rasioKtw: total > 0 ? Number(((hijau / total) * 100).toFixed(1)) : 0,
            };
        });
        const totalMahasiswaAktif = prodiSummary.reduce((sum, p) => sum + p.total, 0);
        return {
            health,
            totalMahasiswaAktif,
            totalAuditEntries: Number(auditTotalRes.rows[0]?.total || 0),
            configRules,
            recentScans: scansRes.rows,
            prodiSummary,
            auditCategorySummary: auditCatRes.rows,
            recentAuditLogs: recentAudit.data,
        };
    }
}
exports.AuditService = AuditService;
