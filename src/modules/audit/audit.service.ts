import { query } from '../../config/database';
import { env } from '../../config/environment';

export class AuditService {
  static async getAuditLogs(limit = 50, offset = 0) {
    const res = await query(
      `SELECT audit_id, username, kategori, aktivitas, kanal, status, badge_type, waktu
       FROM audit_log
       ORDER BY audit_id DESC
       LIMIT $1 OFFSET $2`,
      [limit, offset]
    );

    const rows = res.rows.map((a: any) => ({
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
    const scanRes = await query(
      `SELECT status, jml_mahasiswa, waktu_selesai, waktu_mulai
       FROM scan_run
       ORDER BY scan_id DESC
       LIMIT 1`
    );
    const lastScan = scanRes.rows[0];
    let scanner = {
      status: 'Siap',
      detail: 'Belum ada riwayat pemindaian',
      level: 'success' as 'success' | 'warning' | 'danger',
    };
    if (lastScan) {
      if (lastScan.status === 'SELESAI') {
        scanner = {
          status: 'Online',
          detail: `Terakhir: ${lastScan.jml_mahasiswa || 0} mahasiswa dipindai`,
          level: 'success',
        };
      } else if (lastScan.status === 'BERJALAN') {
        scanner = {
          status: 'Berjalan',
          detail: 'Sedang memindai mahasiswa...',
          level: 'warning',
        };
      } else {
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
      const notifRes = await query(`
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
    } catch {
      // Tabel notification_log belum termigrasi
    }

    // 3. WhatsApp API status (Fonnte)
    const waConfigured = Boolean(
      env.WHATSAPP_API_TOKEN &&
      env.WHATSAPP_API_TOKEN !== 'your_whatsapp_token'
    );
    let whatsapp: { status: string; detail: string; level: 'success' | 'warning' | 'danger' };
    if (!waConfigured) {
      whatsapp = {
        status: 'Nonaktif',
        detail: 'Token WhatsApp belum diatur',
        level: 'warning',
      };
    } else if (waTotal > 0) {
      const pct = Number(((waSent / waTotal) * 100).toFixed(1));
      whatsapp = {
        status: pct >= 80 ? 'Sehat' : 'Perlu Cek',
        detail: `${pct}% terkirim (${waSent}/${waTotal})`,
        level: pct >= 80 ? 'success' : 'warning',
      };
    } else {
      whatsapp = {
        status: 'Siap',
        detail: 'Terkonfigurasi • 0 pengiriman',
        level: 'success',
      };
    }

    // 4. Email API (SMTP) status
    const emailConfigured = Boolean(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS && env.SMTP_FROM);
    let email: { status: string; detail: string; level: 'success' | 'warning' | 'danger' };
    if (!emailConfigured) {
      email = {
        status: 'Nonaktif',
        detail: 'Konfigurasi SMTP belum lengkap',
        level: 'warning',
      };
    } else if (emailTotal > 0) {
      const pct = Number(((emailSent / emailTotal) * 100).toFixed(1));
      email = {
        status: pct >= 80 ? 'Sehat' : 'Gangguan',
        detail: `${pct}% terkirim • Failover aktif (${emailSent}/${emailTotal})`,
        level: pct >= 80 ? 'success' : 'danger',
      };
    } else {
      email = {
        status: 'Siap',
        detail: `Failover aktif • ${env.SMTP_HOST}`,
        level: 'success',
      };
    }

    return { scanner, whatsapp, email };
  }
}
