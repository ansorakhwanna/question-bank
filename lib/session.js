/**
 * جلسة المسؤول: توكن موقّع بـ HMAC في cookie.
 * كل جلسة ليها رقم (sid) بيتسجل في السيرفر، عشان «خروج» يلغيها فعلاً
 * ومش بس يمسح الكوكي من المتصفح.
 */

const crypto = require('crypto');

const COOKIE_NAME = 'qb_admin';
const TTL_MS = 12 * 60 * 60 * 1000; // 12 ساعة

function createSigner(secret) {
  const key = Buffer.isBuffer(secret) ? secret : Buffer.from(String(secret));

  const sign = (payload) => crypto.createHmac('sha256', key).update(payload).digest('base64url');

  return {
    issue(now = Date.now()) {
      const sid = crypto.randomBytes(18).toString('base64url');
      const expiresAt = now + TTL_MS;
      const payload = `${expiresAt}.${sid}`;

      return {
        token: `${payload}.${sign(payload)}`,
        sid,
        expiresAt,
        maxAgeSeconds: Math.floor(TTL_MS / 1000)
      };
    },

    // بيرجع { sid, expiresAt } لو التوقيع سليم والتوكن لسه في وقته، وإلا null.
    parse(token, now = Date.now()) {
      if (typeof token !== 'string') return null;

      const parts = token.split('.');
      if (parts.length !== 3) return null;

      const [expiresAtRaw, sid, signature] = parts;
      if (!/^\d+$/.test(expiresAtRaw) || sid === '' || signature === '') return null;

      const expected = sign(`${expiresAtRaw}.${sid}`);
      const a = Buffer.from(signature);
      const b = Buffer.from(expected);
      if (a.length !== b.length) return null;
      if (!crypto.timingSafeEqual(a, b)) return null;

      const expiresAt = Number(expiresAtRaw);
      if (expiresAt <= now) return null;

      return { sid, expiresAt };
    }
  };
}

module.exports = { COOKIE_NAME, TTL_MS, createSigner };
