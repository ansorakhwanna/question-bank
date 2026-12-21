/**
 * بيحوّل باسورد لـ hash تحطه في ADMIN_PASSWORD_HASH.
 *
 *   npm run hash-password
 *   (اكتب الباسورد واضغط Enter — هيظهر على الشاشة عندك، بس مش بيتحفظ)
 *
 * الملف بيطبع الـ hash بس. الباسورد نفسه مش بيتكتب في أي ملف.
 */

const { hashPassword } = require('../lib/password');

let input = '';

process.stdin.setEncoding('utf8');
process.stdin.on('data', (chunk) => { input += chunk; });
process.stdin.on('end', () => {
  const password = input.split('\n')[0].trim();

  if (password.length < 8) {
    console.error('الباسورد قصير. خليه 8 حروف على الأقل.');
    process.exitCode = 1;
    return;
  }

  console.log(hashPassword(password));
  console.log('\nحط السطر اللي فوق في ADMIN_PASSWORD_HASH (في .env أو في إعدادات الاستضافة).');
});
