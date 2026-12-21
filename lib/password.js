/**
 * تشفير ومقارنة الباسورد بـ scrypt (من crypto المدمجة في Node، مش محتاج مكتبة زيادة).
 * صيغة الهاش: scrypt$salt$hash
 */

const crypto = require('crypto');

const KEY_LENGTH = 64;

function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const derived = crypto.scryptSync(String(password), salt, KEY_LENGTH).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

function verifyHash(password, stored) {
  if (typeof stored !== 'string') return false;
  const parts = stored.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;

  const [, salt, expectedHex] = parts;
  const expected = Buffer.from(expectedHex, 'hex');
  const actual = crypto.scryptSync(String(password), salt, KEY_LENGTH);
  if (expected.length !== actual.length) return false;

  return crypto.timingSafeEqual(actual, expected);
}

// يقارن الباسورد المُدخل بالإعدادات، سواء كان الباسورد خام أو hash.
function verifyPassword(input, config) {
  if (typeof input !== 'string' || input.length === 0) return false;

  if (config.adminPasswordHash) {
    return verifyHash(input, config.adminPasswordHash);
  }

  // مقارنة بوقت ثابت حتى مع الباسورد الخام.
  const a = crypto.scryptSync(input, 'question-bank-admin', KEY_LENGTH);
  const b = crypto.scryptSync(String(config.adminPassword), 'question-bank-admin', KEY_LENGTH);
  return crypto.timingSafeEqual(a, b);
}

module.exports = { hashPassword, verifyHash, verifyPassword };
