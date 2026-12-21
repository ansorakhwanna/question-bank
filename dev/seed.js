/**
 * بيانات تجريبية للتشغيل المحلي بس (npm run dev).
 * مش بتتنادى في npm start، فمش هتلمس قاعدة بيانات حقيقية.
 */

const Question = require('../models/Question');

const SAMPLE_QUESTIONS = [
  {
    college: 'كلية الحاسبات والمعلومات',
    department: 'علوم الحاسب',
    course: 'قواعد البيانات',
    questionText: 'إيه الفرق الأساسي بين المفتاح الأساسي (Primary Key) والمفتاح الفريد (Unique Key)؟',
    options: [
      { optionText: 'المفتاح الأساسي مينفعش يكون NULL، والفريد ينفع', isCorrect: true },
      { optionText: 'الاثنين نفس الحاجة بالظبط', isCorrect: false },
      { optionText: 'الفريد بيسمح بأكثر من NULL، والأساسي لأ', isCorrect: false },
      { optionText: 'المفتاح الأساسي بيسمح بتكرار القيم', isCorrect: false }
    ],
    correctAnswer: 'المفتاح الأساسي مينفعش يكون NULL، والفريد ينفع',
    explanation: 'الجدول بيقبل مفتاح أساسي واحد، ولازم يكون NOT NULL، بينما Unique Key بيسمح بقيمة NULL واحدة على الأقل في معظم قواعد البيانات.',
    difficultyLevel: 'متوسط',
    tags: ['sql', 'keys']
  },
  {
    college: 'كلية الحاسبات والمعلومات',
    department: 'علوم الحاسب',
    course: 'هياكل البيانات',
    questionText: 'المكدس (Stack) بيشتغل بأي ترتيب؟',
    options: [
      { optionText: 'LIFO — آخر واحد يدخل أول واحد يخرج', isCorrect: true },
      { optionText: 'FIFO — أول واحد يدخل أول واحد يخرج', isCorrect: false },
      { optionText: 'ترتيب عشوائي', isCorrect: false },
      { optionText: 'حسب الأولوية', isCorrect: false }
    ],
    correctAnswer: 'LIFO — آخر واحد يدخل أول واحد يخرج',
    explanation: 'الـ Stack بيدخل ويخرج من نفس النهاية (top)، فاللي دخل آخر بيخرج أول.',
    difficultyLevel: 'سهل',
    tags: ['stack', 'data-structures']
  },
  {
    college: 'كلية الحاسبات والمعلومات',
    department: 'نظم المعلومات',
    course: 'شبكات الحاسب',
    questionText: 'بروتوكول HTTP بيشتغل على أنهي طبقة في نموذج TCP/IP؟',
    options: [
      { optionText: 'طبقة التطبيقات (Application)', isCorrect: true },
      { optionText: 'طبقة النقل (Transport)', isCorrect: false },
      { optionText: 'طبقة الإنترنت (Internet)', isCorrect: false },
      { optionText: 'طبقة الوصول للشبكة (Network Access)', isCorrect: false }
    ],
    correctAnswer: 'طبقة التطبيقات (Application)',
    explanation: 'HTTP بروتوكول تطبيقات، وبيستخدم TCP في طبقة النقل تحته.',
    difficultyLevel: 'سهل',
    tags: ['http', 'networks']
  }
];

async function seedIfEmpty() {
  const count = await Question.countDocuments();
  if (count > 0) return { inserted: 0, existing: count };

  await Question.insertMany(SAMPLE_QUESTIONS);
  return { inserted: SAMPLE_QUESTIONS.length, existing: 0 };
}

module.exports = { seedIfEmpty, SAMPLE_QUESTIONS };
