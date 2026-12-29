"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.resetLoginAttempts = exports.registerFailedLogin = exports.checkLoginLockout = exports.resolveLockoutKey = void 0;
const database_1 = require("../config/database");
const response_util_1 = require("../utils/response.util");
const loginAttempts = new Map();
const resolveLockoutKey = async (username, knownUserId) => {
    if (knownUserId)
        return `user:${knownUserId}`;
    const normalized = String(username || '').trim();
    if (!normalized)
        return 'raw:';
    try {
        const res = await (0, database_1.query)(`SELECT user_id FROM users WHERE username = $1 OR nim = $1 ORDER BY CASE WHEN username = $1 THEN 0 ELSE 1 END LIMIT 1`, [normalized]);
        if (res.rows.length > 0) {
            return `user:${res.rows[0].user_id}`;
        }
    }
    catch {
        // Fallback to raw identifier if DB lookup fails
    }
    return `raw:${normalized.toLowerCase()}`;
};
exports.resolveLockoutKey = resolveLockoutKey;
const checkLoginLockout = async (req, res, next) => {
    const username = req.body?.username;
    if (!username) {
        return next();
    }
    const key = await (0, exports.resolveLockoutKey)(username);
    const record = loginAttempts.get(key);
    if (record && record.lockedUntil && record.lockedUntil > Date.now()) {
        const remainingMinutes = Math.ceil((record.lockedUntil - Date.now()) / (60 * 1000));
        (0, response_util_1.sendError)(res, `Akun sementara terkunci karena 5 kali percobaan gagal berturut-turut. Silakan coba lagi dalam ${remainingMinutes} menit.`, 429, 'ACCOUNT_LOCKED');
        return;
    }
    next();
};
exports.checkLoginLockout = checkLoginLockout;
const registerFailedLogin = (key) => {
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
exports.registerFailedLogin = registerFailedLogin;
const resetLoginAttempts = (key) => {
    loginAttempts.delete(key);
};
exports.resetLoginAttempts = resetLoginAttempts;
