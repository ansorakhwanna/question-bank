/**
 * تسجيل دخول المسؤول: باسورد واحد من متغيّرات البيئة، والجلسة في cookie موقّع.
 */

const { getAuth, checkPassword, issueSession, verifySession, revokeSession } = require('../lib/auth');
const { readCookie, serializeCookie } = require('../lib/cookies');

// حد بسيط لمحاولات الدخول: 10 محاولات فاشلة كل 15 دقيقة لكل IP.
const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 10;
const attempts = new Map();

function attemptsKey(req) {
  return req.ip || req.socket.remoteAddress || 'unknown';
}

function isLockedOut(key) {
  const entry = attempts.get(key);
  if (!entry) return false;
  if (Date.now() > entry.resetAt) {
    attempts.delete(key);
    return false;
  }
  return entry.count >= MAX_ATTEMPTS;
}

function recordFailure(key) {
  // حماية بسيطة من إن الـ Map تكبر من غير حدود
  if (attempts.size > 1000) attempts.clear();

  const entry = attempts.get(key);
  if (!entry || Date.now() > entry.resetAt) {
    attempts.set(key, { count: 1, resetAt: Date.now() + WINDOW_MS });
    return;
  }
  entry.count += 1;
}

function isSecureRequest(req) {
  return req.secure || req.headers['x-forwarded-proto'] === 'https';
}

function setSessionCookie(req, res, token, maxAge) {
  const auth = getAuth();
  res.setHeader('Set-Cookie', serializeCookie(auth.cookieName, token, {
    maxAge,
    secure: isSecureRequest(req),
    sameSite: 'Lax',
    httpOnly: true
  }));
}

class AuthController {
  async login(req, res) {
    const key = attemptsKey(req);

    if (isLockedOut(key)) {
      return res.status(429).json({
        error: 'Too many attempts',
        message: 'محاولات كتير غلط. استنى ربع ساعة وجرب تاني.'
      });
    }

    const password = req.body && req.body.password;
    if (typeof password !== 'string' || password === '') {
      return res.status(400).json({ error: 'Password required' });
    }

    if (!checkPassword(password)) {
      recordFailure(key);
      return res.status(401).json({ error: 'Invalid password', message: 'الباسورد غلط.' });
    }

    attempts.delete(key);

    const session = issueSession();
    setSessionCookie(req, res, session.token, session.maxAgeSeconds);

    return res.status(200).json({ authenticated: true });
  }

  async logout(req, res) {
    const token = readCookie(req.headers.cookie, getAuth().cookieName);
    revokeSession(token);
    setSessionCookie(req, res, '', 0);
    return res.status(200).json({ authenticated: false });
  }

  async me(req, res) {
    const token = readCookie(req.headers.cookie, getAuth().cookieName);
    return res.status(200).json({ authenticated: verifySession(token) });
  }
}

module.exports = new AuthController();
