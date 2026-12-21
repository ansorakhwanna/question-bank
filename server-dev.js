/**
 * تشغيل محلي سريع: قاعدة MongoDB مؤقتة في الذاكرة + 3 أسئلة تجريبية.
 * البيانات بتضيع لما تقفل السيرفر، ومفيش أي اتصال بقاعدة حقيقية.
 *
 *   npm run dev
 */

const path = require('path');
const crypto = require('crypto');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const mongoose = require('mongoose');

(async () => {
  const { MongoMemoryServer } = require('mongodb-memory-server');

  const mongod = await MongoMemoryServer.create();
  process.env.MONGO_URI = mongod.getUri('questionBank');

  let generatedPassword = null;
  if (!process.env.ADMIN_PASSWORD && !process.env.ADMIN_PASSWORD_HASH) {
    // باسورد عشوائي لكل جلسة، بيتطبع في التيرمنال بس ومش بيتحفظ في أي ملف.
    generatedPassword = crypto.randomBytes(6).toString('hex');
    process.env.ADMIN_PASSWORD = generatedPassword;
  }

  const { start } = require('./server');
  await start();

  const { seedIfEmpty } = require('./dev/seed');
  const seed = await seedIfEmpty();

  const port = process.env.PORT || 3000;

  console.log('\n────────────────────────────────────────────');
  console.log(`  صفحة الطالب:  http://localhost:${port}/`);
  console.log(`  لوحة الإدارة: http://localhost:${port}/admin`);
  if (generatedPassword) {
    console.log(`  باسورد الإدارة لهذه الجلسة: ${generatedPassword}`);
    console.log('  (بيتغير كل مرة تشغّل npm run dev — مش محفوظ في أي ملف)');
  } else {
    console.log('  باسورد الإدارة: من متغيّرات البيئة اللي عندك.');
  }
  if (seed.inserted > 0) {
    console.log(`  اتضاف ${seed.inserted} أسئلة تجريبية.`);
  }
  console.log('  البيانات مؤقتة: بتتمسح لما تقفل السيرفر.');
  console.log('────────────────────────────────────────────\n');

  const shutdown = async () => {
    console.log('\nبغلق السيرفر...');
    await mongoose.disconnect().catch(() => {});
    await mongod.stop().catch(() => {});
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
})().catch((err) => {
  console.error('Failed to start dev server:', err.message);
  process.exitCode = 1;
});
