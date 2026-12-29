"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.NotificationService = void 0;
const database_1 = require("../../config/database");
const whatsapp_adapter_1 = require("../../integrations/whatsapp/whatsapp.adapter");
const email_adapter_1 = require("../../integrations/email/email.adapter");
const logger_util_1 = require("../../utils/logger.util");
class NotificationService {
    static async sendNotificationWithFailover(riskId, userId, toPhone, toEmail, subject, messageText) {
        let kanal = toPhone ? 'WHATSAPP' : 'EMAIL';
        let statusKirim = 'GAGAL';
        let attempts = 0;
        if (toPhone) {
            attempts++;
            const waRes = await whatsapp_adapter_1.WhatsAppAdapter.sendMessage(toPhone, messageText);
            if (waRes.success) {
                statusKirim = 'TERKIRIM';
            }
            else {
                logger_util_1.logger.warn('WhatsApp gagal; mencoba fallback ke email.', waRes.error);
            }
        }
        if (statusKirim !== 'TERKIRIM' && toEmail) {
            kanal = 'EMAIL';
            attempts++;
            const emailRes = await email_adapter_1.EmailAdapter.sendEmail(toEmail, subject, `<div style="font-family:sans-serif;padding:16px;">
          <h2>${this.escapeHtml(subject)}</h2>
          <p>${this.escapeHtml(messageText).replace(/\n/g, '<br/>')}</p>
          <hr/>
          <p><small>Sistem Early Warning System (EWS) - Universitas Dinamika</small></p>
        </div>`);
            if (emailRes.success) {
                statusKirim = 'FALLBACK_EMAIL_SENT';
            }
            else {
                logger_util_1.logger.error('Fallback email gagal.', emailRes.error);
            }
        }
        const logRes = await (0, database_1.query)(`INSERT INTO notification_log (risk_id, penerima_user_id, kanal, isi_pesan, waktu_kirim, status_kirim, jml_percobaan)
       VALUES ($1, $2, $3, $4, NOW(), $5, $6)
       RETURNING notif_id, kanal, status_kirim, waktu_kirim`, [riskId, userId, kanal, messageText, statusKirim, attempts]);
        return logRes.rows[0];
    }
    static escapeHtml(value) {
        return value.replace(/[&<>"']/g, (character) => {
            const entities = {
                '&': '&amp;',
                '<': '&lt;',
                '>': '&gt;',
                '"': '&quot;',
                "'": '&#39;',
            };
            return entities[character];
        });
    }
    static async getNotificationLogs(limit = 50, offset = 0) {
        const res = await (0, database_1.query)(`SELECT nl.notif_id, nl.risk_id, nl.kanal, nl.isi_pesan, nl.waktu_kirim, nl.status_kirim, nl.jml_percobaan,
              u.username, u.nim, m.nama as nama_mahasiswa
       FROM notification_log nl
       JOIN users u ON nl.penerima_user_id = u.user_id
       LEFT JOIN mahasiswa m ON u.nim = m.nim
       ORDER BY nl.waktu_kirim DESC
       LIMIT $1 OFFSET $2`, [limit, offset]);
        return res.rows;
    }
}
exports.NotificationService = NotificationService;
