import { env } from '../../config/environment';

export interface WhatsAppSendResult {
  success: boolean;
  messageId?: string;
  error?: string;
}

export class WhatsAppAdapter {
  static normalizePhoneNumber(phone: string): string {
    let cleaned = phone.replace(/[^0-9]/g, '');
    if (cleaned.startsWith('0')) {
      cleaned = '62' + cleaned.slice(1);
    }
    return cleaned;
  }

  static async sendMessage(toPhone: string, message: string): Promise<WhatsAppSendResult> {
    const normalizedPhone = this.normalizePhoneNumber(toPhone);

    if (!env.WHATSAPP_API_TOKEN) {
      return { success: false, error: 'WHATSAPP_API_TOKEN belum diatur.' };
    }
    if (normalizedPhone.length < 8) {
      return { success: false, error: 'Nomor WhatsApp penerima tidak valid.' };
    }

    const body = new FormData();
    body.set('target', normalizedPhone);
    body.set('message', message);
    body.set('countryCode', '0');

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);
    try {
      const response = await fetch(env.WHATSAPP_API_URL, {
        method: 'POST',
        headers: { Authorization: env.WHATSAPP_API_TOKEN },
        body,
        signal: controller.signal,
      });

      if (!response.ok) {
        return { success: false, error: `Fonnte menolak permintaan (HTTP ${response.status}).` };
      }

      const result: unknown = await response.json();
      if (!result || typeof result !== 'object') {
        return { success: false, error: 'Respons Fonnte tidak valid.' };
      }

      const payload = result as Record<string, unknown>;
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
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Koneksi ke Fonnte gagal.',
      };
    } finally {
      clearTimeout(timeoutId);
    }
  }
}
