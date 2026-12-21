/**
 * إعدادات المشروع: الباسورد ومفتاح الجلسة.
 * مفيش أي باسورد مكتوب في الكود، كله بييجي من متغيّرات البيئة (environment variables).
 */

const crypto = require('crypto');

let cached = null;

function loadConfig() {
  if (cached) return cached;

  const adminPassword = process.env.ADMIN_PASSWORD || '';
  const adminPasswordHash = process.env.ADMIN_PASSWORD_HASH || '';

  if (!adminPassword && !adminPasswordHash) {
    throw new Error(
      'مفيش باسورد للوحة الإدارة.\n' +
      '  - للتجربة السريعة: npm run dev (بيولّد باسورد مؤقت ويطبعه في التيرمنال).\n' +
      '  - للتشغيل العادي: حط ADMIN_PASSWORD أو ADMIN_PASSWORD_HASH في متغيّرات البيئة (شوف .env.example).'
    );
  }

  // مفتاح توقيع الجلسة: من SESSION_SECRET لو موجود، وإلا مشتق من الباسورد.
  const sessionSecret = process.env.SESSION_SECRET
    ? process.env.SESSION_SECRET
    : crypto.createHash('sha256')
        .update('question-bank-session|' + (adminPasswordHash || adminPassword))
        .digest();

  cached = {
    adminPassword,
    adminPasswordHash,
    sessionSecret,
    // بتغيّر الباسورد؟ كل الجلسات القديمة بتتلغي تلقائيًا لأن المفتاح بيتغير.
    isDevPasswordGenerated: false
  };
  return cached;
}

module.exports = { loadConfig };
