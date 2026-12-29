"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.WhatsAppAdapter = void 0;
const environment_1 = require("../../config/environment");
class WhatsAppAdapter {
    static normalizePhoneNumber(phone) {
        let cleaned = phone.replace(/[^0-9]/g, '');
        if (cleaned.startsWith('0')) {
            cleaned = '62' + cleaned.slice(1);
        }
        return cleaned;
    }
    static async sendMessage(toPhone, message) {
        const normalizedPhone = this.normalizePhoneNumber(toPhone);
        if (!environment_1.env.WHATSAPP_API_TOKEN || environment_1.env.WHATSAPP_API_TOKEN === 'your_whatsapp_token') {
            return { success: false, error: 'WHATSAPP_API_TOKEN belum diatur.' };
        }
        if (normalizedPhone.length < 8) {
            return { success: false, error: 'Nomor WhatsApp penerima tidak valid.' };
        }
        /* =========================================================================
         * META WHATSAPP CLOUD API (SEMENTARA DI-COMMENT)
         * =========================================================================
        if (!env.WHATSAPP_PHONE_NUMBER_ID) {
          return { success: false, error: 'WHATSAPP_PHONE_NUMBER_ID belum diatur.' };
        }
        const url = `https://graph.facebook.com/${env.WHATSAPP_API_VERSION}/${env.WHATSAPP_PHONE_NUMBER_ID}/messages`;
    
        const requestBody = env.WHATSAPP_TEMPLATE_NAME
          ? {
              messaging_product: 'whatsapp',
              to: normalizedPhone,
              type: 'template',
              template: {
                name: env.WHATSAPP_TEMPLATE_NAME,
                language: { code: env.WHATSAPP_TEMPLATE_LANG },
              },
            }
          : {
              messaging_product: 'whatsapp',
              recipient_type: 'individual',
              to: normalizedPhone,
              type: 'text',
              text: {
                preview_url: false,
                body: message,
              },
            };
    
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 10000);
        try {
          const response = await fetch(url, {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${env.WHATSAPP_API_TOKEN}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(requestBody),
            signal: controller.signal,
          });
    
          const result: unknown = await response.json().catch(() => null);
          const payload = result && typeof result === 'object' ? (result as Record<string, unknown>) : null;
    
          if (!response.ok) {
            const metaError =
              payload?.error && typeof payload.error === 'object'
                ? (payload.error as Record<string, unknown>).message
                : null;
            return {
              success: false,
              error:
                typeof metaError === 'string'
                  ? `Meta WhatsApp API: ${metaError}`
                  : `Meta WhatsApp API menolak permintaan (HTTP ${response.status}).`,
            };
          }
    
          const messages = Array.isArray(payload?.messages) ? payload.messages : [];
          const firstMessage = messages[0] && typeof messages[0] === 'object' ? (messages[0] as Record<string, unknown>) : null;
    
          return {
            success: true,
            messageId: typeof firstMessage?.id === 'string' ? firstMessage.id : undefined,
          };
        } catch (error) {
          return {
            success: false,
            error: error instanceof Error ? error.message : 'Koneksi ke Meta WhatsApp Cloud API gagal.',
          };
        } finally {
          clearTimeout(timeoutId);
        }
        ========================================================================= */
        // =========================================================================
        // FONNTE API (AKTIF)
        // =========================================================================
        const body = new FormData();
        body.set('target', normalizedPhone);
        body.set('message', message);
        body.set('countryCode', '0');
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 10000);
        try {
            const response = await fetch(environment_1.env.WHATSAPP_API_URL, {
                method: 'POST',
                headers: { Authorization: environment_1.env.WHATSAPP_API_TOKEN },
                body,
                signal: controller.signal,
            });
            if (!response.ok) {
                return { success: false, error: `Fonnte menolak permintaan (HTTP ${response.status}).` };
            }
            const result = await response.json();
            if (!result || typeof result !== 'object') {
                return { success: false, error: 'Respons Fonnte tidak valid.' };
            }
            const payload = result;
            if (payload.status !== true) {
                const reason = typeof payload.reason === 'string' ? payload.reason : null;
                const detail = typeof payload.detail === 'string' ? payload.detail : null;
                return {
                    success: false,
                    error: reason || detail || 'Fonnte mengembalikan status gagal.',
                };
            }
            return {
                success: true,
                messageId: typeof payload.id === 'string' ? payload.id : undefined,
            };
        }
        catch (error) {
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Koneksi ke Fonnte gagal.',
            };
        }
        finally {
            clearTimeout(timeoutId);
        }
    }
}
exports.WhatsAppAdapter = WhatsAppAdapter;
