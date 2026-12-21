/**
 * بوّاب لوحة الإدارة: أي طلب من غير جلسة صحيحة بيترجع 401 قبل ما يوصل لأي بيانات.
 * الحماية هنا على السيرفر، مش في الواجهة، فحتى لو حد فتح /admin أو نادى الـ API
 * بنفسه من غير المتصفح، مش هيقدر يقرأ ولا يضيف أسئلة.
 */

const { getAuth, verifySession } = require('../lib/auth');
const { readCookie } = require('../lib/cookies');

module.exports = function requireAdmin(req, res, next) {
  const token = readCookie(req.headers.cookie, getAuth().cookieName);

  if (!verifySession(token)) {
    return res.status(401).json({
      error: 'Unauthorized',
      message: 'لازم تسجّل دخول الأول.'
    });
  }

  return next();
};
