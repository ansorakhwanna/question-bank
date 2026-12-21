/**
 * الملف الرئيسي: Express + Mongoose.
 * بيقدّم الواجهة من مجلد public، والـ API تحت /api.
 *
 * الصفحات:
 *   /        صفحة الطالب (الأسئلة والتسليم)
 *   /admin   صفحة المسؤول (تسجيل دخول + إضافة أسئلة)
 */

const path = require('path');
const fs = require('fs');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const express = require('express');
const mongoose = require('mongoose');

const questionRoutes = require('./routes/questionRoutes');
const quizRoutes = require('./routes/quizRoutes');
const authRoutes = require('./routes/authRoutes');
const { getAuth } = require('./lib/auth');


// يحدد مكان ملفات الواجهة سواء شغّلنا المشروع محليًا أو على استضافة serverless
function publicFile(name) {
  const candidates = [
    path.join(__dirname, 'public', name),
    path.join(process.cwd(), 'public', name),
    path.join(process.cwd(), '..', 'public', name),
    path.join(process.cwd(), '..', '..', 'public', name)
  ];
  return candidates.find((candidate) => fs.existsSync(candidate)) || candidates[0];
}

const app = express();

app.disable('x-powered-by');
app.set('trust proxy', 1); // عشان نعرف إحنا على HTTPS ولا لأ ورا استضافة زي Render

app.use(express.json({ limit: '100kb' }));

// الملفات الثابتة (CSS و JS)
app.use(express.static(path.join(__dirname, 'public'), { index: false }));

// صفحة الطالب
app.get('/', (req, res) => {
  res.sendFile(publicFile('index.html'));
});

// صفحة المسؤول (الصفحة نفسها مش سر، لكن البيانات ورا تسجيل دخول)
app.get('/admin', (req, res) => {
  res.sendFile(publicFile('admin.html'));
});

app.get('/favicon.ico', (req, res) => res.status(204).end());

// الـ API
app.use('/api/auth', authRoutes);
app.use('/api/quiz', quizRoutes);
app.use('/api/admin/questions', questionRoutes);

// أي مسار API مش موجود
app.use('/api', (req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// معالج أخطاء عام
app.use((err, req, res, next) => { // eslint-disable-line no-unused-vars
  console.error('Unhandled error:', err.message);
  res.status(500).json({ error: 'Internal server error' });
});

async function start(options = {}) {
  const uri = options.mongoUri || process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/questionBank';

  // بيفشل بسرعة لو مفيش باسورد متظبط، بدل ما يشتغل من غير حماية.
  getAuth();

  await mongoose.connect(uri);
  console.log('Connected to MongoDB successfully');

  const port = Number(process.env.PORT || 3000);

  return new Promise((resolve, reject) => {
    const server = app.listen(port, () => {
      console.log(`Server is running on http://localhost:${port}`);
      resolve(server);
    });
    server.on('error', reject);
  });
}

if (require.main === module) {
  start().catch((err) => {
    console.error('Failed to start:', err.message);
    process.exitCode = 1;
  });
}

module.exports = { app, start };
