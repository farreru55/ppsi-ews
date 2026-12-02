"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.NotificationService = void 0;
const database_1 = require("../../config/database");
const whatsapp_adapter_1 = require("../../integrations/whatsapp/whatsapp.adapter");
const email_adapter_1 = require("../../integrations/email/email.adapter");
class NotificationService {
    /**
     * Mengirim notifikasi dengan mekanisme failover (WhatsApp -> Email) dan mencatat ke notifikasi.
     */
    static async sendNotificationWithFailover(riskId, userId, jenis, toPhone, toEmail, subject, messageText) {
        let kanal = 'WHATSAPP';
        let statusKirim = 'TERKIRIM';
        let attempts = 1;
        // 1. Coba kirim via WhatsApp jika nomor tersedia
        let waSuccess = false;
        if (toPhone) {
            const waRes = await whatsapp_adapter_1.WhatsAppAdapter.sendMessage(toPhone, messageText);
            if (waRes.success) {
                waSuccess = true;
            }
        }
        if (!waSuccess) {
            // 2. Failover ke Email (BRL-10, FR4)
            attempts++;
            kanal = 'EMAIL';
            if (toEmail) {
                const emailRes = await email_adapter_1.EmailAdapter.sendEmail(toEmail, subject, `<div style="font-family:sans-serif;padding:16px;">
            <h2>${subject}</h2>
            <p>${messageText.replace(/\n/g, '<br/>')}</p>
            <hr/>
            <p><small>Sistem Early Warning System (EWS) - Universitas Dinamika</small></p>
          </div>`);
                if (emailRes.success) {
                    statusKirim = 'FALLBACK_EMAIL';
                }
                else {
                    statusKirim = 'GAGAL';
                }
            }
            else {
                statusKirim = 'GAGAL';
            }
        }
        // 3. Catat ke notifikasi
        const logRes = await (0, database_1.query)(`INSERT INTO notifikasi (
         risk_id, penerima_user_id, jenis, kanal, isi_pesan,
         waktu_kirim, status_kirim, jml_percobaan
       )
       VALUES ($1, $2, $3, $4, $5, NOW(), $6, $7)
       RETURNING notif_id, risk_id, jenis, kanal, status_kirim, waktu_kirim`, [riskId, userId, jenis, kanal, messageText, statusKirim, attempts]);
        return logRes.rows[0];
    }
    static async getNotificationLogs(userId, limit = 50, offset = 0) {
        const res = await (0, database_1.query)(`SELECT n.notif_id, n.risk_id, n.jenis, n.kanal, n.isi_pesan,
              n.waktu_kirim, n.status_kirim, n.jml_percobaan,
              n.status_respons, n.waktu_respons
       FROM notifikasi n
       WHERE n.penerima_user_id = $1
       ORDER BY n.waktu_kirim DESC NULLS LAST, n.notif_id DESC
       LIMIT $2 OFFSET $3`, [userId, limit, offset]);
        return res.rows;
    }
}
exports.NotificationService = NotificationService;
