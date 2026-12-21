/** قراءة وكتابة الكوكيز من غير أي مكتبة إضافية. */

function readCookie(cookieHeader, name) {
  if (typeof cookieHeader !== 'string' || cookieHeader === '') return null;

  const parts = cookieHeader.split(';');
  for (const part of parts) {
    const eq = part.indexOf('=');
    if (eq === -1) continue;
    const key = part.slice(0, eq).trim();
    if (key === name) {
      return decodeURIComponent(part.slice(eq + 1).trim());
    }
  }
  return null;
}

function serializeCookie(name, value, options = {}) {
  const bits = [`${name}=${encodeURIComponent(value)}`];
  bits.push(`Path=${options.path || '/'}`);
  if (options.maxAge !== undefined) bits.push(`Max-Age=${options.maxAge}`);
  if (options.httpOnly !== false) bits.push('HttpOnly');
  bits.push(`SameSite=${options.sameSite || 'Lax'}`);
  if (options.secure) bits.push('Secure');
  return bits.join('; ');
}

module.exports = { readCookie, serializeCookie };
