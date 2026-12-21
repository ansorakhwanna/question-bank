/**
 * تجميع كل حاجة خاصة بالدخول في مكان واحد:
 * الإعدادات + توقيع الجلسة + فحص الباسورد + قائمة الجلسات الشغالة.
 */

const { loadConfig } = require('./config');
const { verifyPassword } = require('./password');
const { createSigner, COOKIE_NAME, TTL_MS } = require('./session');

let state = null;

function getAuth() {
  if (state) return state;

  const config = loadConfig();
  state = {
    config,
    signer: createSigner(config.sessionSecret),
    cookieName: COOKIE_NAME,
    ttlMs: TTL_MS,
    // الجلسات الشغالة: sid -> وقت الانتهاء.
    // في الذاكرة، فلو السيرفر اتعمل له restart كل الناس بتسجّل دخول تاني.
    sessions: new Map()
  };
  return state;
}

function pruneExpired(auth) {
  const now = Date.now();
  for (const [sid, expiresAt] of auth.sessions) {
    if (expiresAt <= now) auth.sessions.delete(sid);
  }
}

function issueSession() {
  const auth = getAuth();
  pruneExpired(auth);

  const session = auth.signer.issue();
  auth.sessions.set(session.sid, session.expiresAt);
  return session;
}

function verifySession(token) {
  const auth = getAuth();
  const parsed = auth.signer.parse(token);
  if (!parsed) return false;

  const expiresAt = auth.sessions.get(parsed.sid);
  if (!expiresAt || expiresAt <= Date.now()) {
    auth.sessions.delete(parsed.sid);
    return false;
  }
  return true;
}

function revokeSession(token) {
  const auth = getAuth();
  const parsed = auth.signer.parse(token);
  if (parsed) auth.sessions.delete(parsed.sid);
}

function checkPassword(input) {
  return verifyPassword(input, getAuth().config);
}

module.exports = {
  getAuth,
  checkPassword,
  issueSession,
  verifySession,
  revokeSession
};
