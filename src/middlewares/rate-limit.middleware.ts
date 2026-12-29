import { Request, Response, NextFunction } from 'express';
import { query } from '../config/database';
import { sendError } from '../utils/response.util';

interface LoginAttemptRecord {
  attempts: number;
  lockedUntil?: number;
}

const loginAttempts = new Map<string, LoginAttemptRecord>();

export const resolveLockoutKey = async (username: string, knownUserId?: number): Promise<string> => {
  if (knownUserId) return `user:${knownUserId}`;
  const normalized = String(username || '').trim();
  if (!normalized) return 'raw:';
  try {
    const res = await query(
      `SELECT user_id FROM users WHERE username = $1 OR nim = $1 ORDER BY CASE WHEN username = $1 THEN 0 ELSE 1 END LIMIT 1`,
      [normalized]
    );
    if (res.rows.length > 0) {
      return `user:${res.rows[0].user_id}`;
    }
  } catch {
    // Fallback to raw identifier if DB lookup fails
  }
  return `raw:${normalized.toLowerCase()}`;
};

export const checkLoginLockout = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  const username = req.body?.username;
  if (!username) {
    return next();
  }

  const key = await resolveLockoutKey(username);
  const record = loginAttempts.get(key);
  if (record && record.lockedUntil && record.lockedUntil > Date.now()) {
    const remainingMinutes = Math.ceil((record.lockedUntil - Date.now()) / (60 * 1000));
    sendError(
      res,
      `Akun sementara terkunci karena 5 kali percobaan gagal berturut-turut. Silakan coba lagi dalam ${remainingMinutes} menit.`,
      429,
      'ACCOUNT_LOCKED'
    );
    return;
  }

  next();
};

export const registerFailedLogin = (key: string): { locked: boolean; remainingAttempts: number } => {
  const now = Date.now();
  const current = loginAttempts.get(key) || { attempts: 0 };

  if (current.lockedUntil && current.lockedUntil <= now) {
    current.attempts = 0;
    current.lockedUntil = undefined;
  }

  current.attempts += 1;
  if (current.attempts >= 5) {
    current.lockedUntil = now + 15 * 60 * 1000; // 15 menit
    loginAttempts.set(key, current);
    return { locked: true, remainingAttempts: 0 };
  }

  loginAttempts.set(key, current);
  return { locked: false, remainingAttempts: 5 - current.attempts };
};

export const resetLoginAttempts = (key: string): void => {
  loginAttempts.delete(key);
};
