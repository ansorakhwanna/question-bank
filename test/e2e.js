/**
 * اختبار كامل للسيرفر على قاعدة مؤقتة في الذاكرة (مش قاعدة حقيقية).
 *   npm test
 *
 * بيتأكد من:
 *  - إن الإجابات الصح مش بتخرج قبل التسليم
 *  - إن التصحيح على السيرفر صح
 *  - إن إضافة/قراءة/حذف الأسئلة محتاجة تسجيل دخول
 */

const path = require('path');
const crypto = require('crypto');

const ADMIN_PASSWORD = crypto.randomBytes(12).toString('hex');
process.env.ADMIN_PASSWORD = ADMIN_PASSWORD;
process.env.PORT = '0';
process.env.MONGO_URI = 'mongodb://127.0.0.1:1/never-used';

const { MongoMemoryServer } = require('mongodb-memory-server');
const mongoose = require('mongoose');

let passed = 0;
let failed = 0;

function check(name, condition, detail) {
  if (condition) {
    passed += 1;
    console.log(`  ok   ${name}`);
  } else {
    failed += 1;
    console.log(`  FAIL ${name}${detail ? ' — ' + detail : ''}`);
  }
}

(async () => {
  const mongod = await MongoMemoryServer.create();
  const { app, start } = require('../server');

  // نبدأ السيرفر على بورت عشوائي
  process.env.MONGO_URI = mongod.getUri('questionBankTest');
  const server = await start({ mongoUri: process.env.MONGO_URI });
  const port = server.address().port;
  const base = `http://127.0.0.1:${port}`;

  const json = async (res) => {
    const text = await res.text();
    try { return JSON.parse(text); } catch { return { raw: text }; }
  };

  console.log('\n— صفحات الويب —');
  const quizPage = await fetch(`${base}/`);
  const quizHtml = await quizPage.text();
  check('GET / بيرجع صفحة الطالب', quizPage.status === 200 && quizHtml.includes('بنك الأسئلة'));

  const adminPage = await fetch(`${base}/admin`);
  const adminHtml = await adminPage.text();
  check('GET /admin بيرجع صفحة المسؤول', adminPage.status === 200 && adminHtml.includes('تسجيل دخول المسؤول'));
  check('صفحة الطالب مش فيها فورم إضافة', !quizHtml.includes('question-form'));

  console.log('\n— الإجابة الصح مش بتخرج قبل التسليم —');
  const emptyQuiz = await fetch(`${base}/api/quiz/questions`);
  const emptyPayload = await json(emptyQuiz);
  check('قبل أي أسئلة: القائمة فاضية', emptyQuiz.status === 200 && emptyPayload.count === 0);

  // إضافة أسئلة بدون تسجيل دخول لازم تفشل
  console.log('\n— الحماية على السيرفر —');
  const anonAdd = await fetch(`${base}/api/admin/questions/add`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ questionText: 'x', college: 'c', department: 'd', course: 'co', options: ['a', 'b'], correctAnswer: 0 })
  });
  check('إضافة سؤال من غير تسجيل دخول -> 401', anonAdd.status === 401, `status ${anonAdd.status}`);

  const anonList = await fetch(`${base}/api/admin/questions`);
  check('قراءة كل الأسئلة من غير تسجيل دخول -> 401', anonList.status === 401, `status ${anonList.status}`);

  const anonDelete = await fetch(`${base}/api/admin/questions/64b7f9f2f1a2b3c4d5e6f7a8`, { method: 'DELETE' });
  check('حذف سؤال من غير تسجيل دخول -> 401', anonDelete.status === 401, `status ${anonDelete.status}`);

  const wrongLogin = await fetch(`${base}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password: 'not-the-password' })
  });
  check('باسورد غلط -> 401', wrongLogin.status === 401, `status ${wrongLogin.status}`);

  console.log('\n— تسجيل الدخول —');
  const login = await fetch(`${base}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password: ADMIN_PASSWORD })
  });
  const setCookie = login.headers.get('set-cookie') || '';
  const cookie = setCookie.split(';')[0];
  check('الباسورد الصح -> 200', login.status === 200, `status ${login.status}`);
  check('السيرفر بيرجع cookie جلسة HttpOnly', /qb_admin=/.test(cookie) && /HttpOnly/i.test(setCookie), setCookie.slice(0, 80));

  const me = await fetch(`${base}/api/auth/me`, { headers: { cookie } });
  const mePayload = await json(me);
  check('GET /api/auth/me بيأكد الجلسة', mePayload.authenticated === true);

  console.log('\n— إضافة الأسئلة (مسجّل دخول) —');
  const created = [];
  const samples = [
    { questionText: 'سؤال تجريبي أول', correctAnswer: 0 },
    { questionText: 'سؤال تجريبي تاني', correctAnswer: 2 }
  ];

  for (const sample of samples) {
    const res = await fetch(`${base}/api/admin/questions/add`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', cookie },
      body: JSON.stringify({
        questionText: sample.questionText,
        college: 'كلية الحاسبات والمعلومات',
        department: 'علوم الحاسب',
        course: 'قواعد البيانات',
        difficultyLevel: 'سهل',
        options: ['الخيار أ', 'الخيار ب', 'الخيار ج', 'الخيار د'],
        correctAnswer: sample.correctAnswer,
        explanation: 'شرح تجريبي'
      })
    });
    const payload = await json(res);
    check(`إضافة "${sample.questionText}" -> 201`, res.status === 201, `status ${res.status}`);
    created.push(payload.data);
  }

  check('الإجابة الصح اتحولت لنص الخيار', created[1] && created[1].correctAnswer === 'الخيار ج', created[1] && created[1].correctAnswer);
  check('isCorrect اتعلّم على الخيار الصح', created[0] && created[0].options[0].isCorrect === true);

  console.log('\n— شكل الأسئلة للطالب —');
  const quiz = await fetch(`${base}/api/quiz/questions?limit=20`);
  const quizRaw = await quiz.text();
  const quizPayload = JSON.parse(quizRaw);

  check('الطالب بيشوف الأسئلة', quiz.status === 200 && quizPayload.count === 2, `count ${quizPayload.count}`);
  check('مفيش correctAnswer في الرد', !quizRaw.includes('correctAnswer'));
  check('مفيش isCorrect في الرد', !quizRaw.includes('isCorrect'));
  check('مفيش explanation في الرد', !quizRaw.includes('explanation'));
  check('مفيش _id في الرد', !quizRaw.includes('"_id"'));
  check('كل سؤال فيه id و options نصية', quizPayload.data.every((q) => q.id && q.options.every((o) => typeof o.optionText === 'string')));

  console.log('\n— التصحيح بعد التسليم —');
  const first = quizPayload.data.find((q) => q.questionText === 'سؤال تجريبي أول');
  const second = quizPayload.data.find((q) => q.questionText === 'سؤال تجريبي تاني');

  const submit = await fetch(`${base}/api/quiz/submit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      answers: [
        { questionId: first.id, optionIndex: 0 }, // صح
        { questionId: second.id, optionIndex: 1 } // غلط (الصح 2)
      ]
    })
  });
  const result = await json(submit);

  check('التسليم -> 200', submit.status === 200, `status ${submit.status}`);
  check('الدرجة 1 من 2', result.score && result.score.correct === 1 && result.score.total === 2, JSON.stringify(result.score));
  check('السؤال الأول اتحسب صح', result.results && result.results[0].isCorrect === true);
  check('السؤال التاني اتحسب غلط', result.results && result.results[1].isCorrect === false);
  check('الإجابة الصح بترجع بعد التسليم', result.results && result.results[1].correctOptionText === 'الخيار ج');
  check('شرح الإجابة بيرجع بعد التسليم', result.results && result.results[1].explanation === 'شرح تجريبي');

  const submitEmpty = await fetch(`${base}/api/quiz/submit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ answers: [] })
  });
  check('تسليم من غير إجابات -> 400', submitEmpty.status === 400, `status ${submitEmpty.status}`);

  console.log('\n— الحذف —');
  const list = await fetch(`${base}/api/admin/questions?limit=10`, { headers: { cookie } });
  const listPayload = await json(list);
  check('لوحة الإدارة بتشوف الإجابات الصح', listPayload.data[0].correctAnswer !== undefined);

  const del = await fetch(`${base}/api/admin/questions/${created[0]._id}`, { method: 'DELETE', headers: { cookie } });
  check('حذف سؤال -> 200', del.status === 200, `status ${del.status}`);

  const afterDelete = await json(await fetch(`${base}/api/quiz/questions`, { headers: { cookie } }));
  check('السؤال اتحذف فعلاً', afterDelete.count === 1, `count ${afterDelete.count}`);

  console.log('\n— تسجيل الخروج —');
  const logout = await fetch(`${base}/api/auth/logout`, { method: 'POST', headers: { cookie } });
  check('الخروج -> 200', logout.status === 200);
  const afterLogout = await json(await fetch(`${base}/api/admin/questions`, { headers: { cookie } }));
  check('بعد الخروج القراءة مرفوضة (الجلسة انتهت)', afterLogout.error === 'Unauthorized');

  console.log(`\nالنتيجة: ${passed} نجح، ${failed} فشل\n`);

  server.close();
  await mongoose.disconnect();
  await mongod.stop();

  process.exitCode = failed === 0 ? 0 : 1;
})().catch(async (err) => {
  console.error('Test crashed:', err);
  process.exitCode = 1;
});
