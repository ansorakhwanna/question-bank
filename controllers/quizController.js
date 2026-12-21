/**
 * الواجهة العامة للطالب: بياخد الأسئلة من غير الإجابات، وبيصحّح على السيرفر بعد التسليم.
 *
 * القاعدة الأساسية: الإجابة الصح ما بتخرجش من السيرفر قبل ما الطالب يسلّم.
 * عشان كده الدوال هنا بتبني كل سؤال من الحقول المسموح بيها فقط،
 * مش بترجع مستند الـ Question زي ما هو.
 */

const mongoose = require('mongoose');
const Question = require('../models/Question');

const MAX_QUESTIONS = 50;
const MAX_ANSWERS = 100;

function parseLimit(value) {
  const parsed = parseInt(value, 10);
  if (Number.isNaN(parsed)) return 20;
  return Math.min(Math.max(parsed, 1), MAX_QUESTIONS);
}

function buildFilter(query) {
  const filter = {};
  if (query.college) filter.college = query.college;
  if (query.department) filter.department = query.department;
  if (query.course) filter.course = query.course;
  if (query.difficultyLevel) filter.difficultyLevel = query.difficultyLevel;
  return filter;
}

// مكان الإجابة الصح جوه مصفوفة الخيارات.
function correctIndexOf(question) {
  const options = question.options || [];
  const flagged = options.findIndex((option) => option.isCorrect === true);
  if (flagged !== -1) return flagged;
  return options.findIndex((option) => option.optionText === question.correctAnswer);
}

// الشكل اللي بيتبعت للطالب قبل التسليم: مفيش أي حاجة بتقول الإجابة الصح.
function toPublicQuestion(question) {
  return {
    id: question._id.toString(),
    questionText: question.questionText,
    college: question.college,
    department: question.department,
    course: question.course,
    difficultyLevel: question.difficultyLevel,
    options: (question.options || []).map((option, index) => ({
      index,
      optionText: option.optionText
    }))
  };
}

class QuizController {
  // GET /api/quiz/questions
  async getQuestions(req, res) {
    try {
      const limit = parseLimit(req.query.limit);
      const questions = await Question.find(buildFilter(req.query))
        .limit(limit)
        .sort({ createdAt: -1 });

      return res.status(200).json({
        count: questions.length,
        data: questions.map(toPublicQuestion)
      });
    } catch (error) {
      console.error('Error loading quiz questions:', error);
      return res.status(500).json({ error: 'Internal server error' });
    }
  }

  // POST /api/quiz/submit
  // body: { answers: [{ questionId, optionIndex }] }
  async submit(req, res) {
    try {
      const answers = req.body && req.body.answers;

      if (!Array.isArray(answers) || answers.length === 0) {
        return res.status(400).json({ error: 'Answers required', message: 'مفيش إجابات مبعوتة.' });
      }
      if (answers.length > MAX_ANSWERS) {
        return res.status(400).json({ error: 'Too many answers' });
      }

      const ids = [];
      for (const answer of answers) {
        if (!answer || typeof answer.questionId !== 'string') {
          return res.status(400).json({ error: 'Invalid answer entry' });
        }
        if (!mongoose.Types.ObjectId.isValid(answer.questionId)) {
          return res.status(400).json({ error: 'Invalid question id' });
        }
        ids.push(answer.questionId);
      }

      const questions = await Question.find({ _id: { $in: ids } });
      const byId = new Map(questions.map((question) => [question._id.toString(), question]));

      let correctCount = 0;
      const results = [];

      for (const answer of answers) {
        const question = byId.get(answer.questionId);
        if (!question) {
          return res.status(400).json({
            error: 'Unknown question',
            message: 'في سؤال مش موجود في القاعدة.'
          });
        }

        const chosenIndex = Number.isInteger(answer.optionIndex) ? answer.optionIndex : -1;
        const answerIndex = correctIndexOf(question);
        const isCorrect = chosenIndex >= 0 && chosenIndex === answerIndex;
        if (isCorrect) correctCount += 1;

        results.push({
          questionId: question._id.toString(),
          questionText: question.questionText,
          options: (question.options || []).map((option, index) => ({ index, optionText: option.optionText })),
          yourIndex: chosenIndex,
          correctIndex: answerIndex,
          correctOptionText: answerIndex >= 0 ? question.options[answerIndex].optionText : question.correctAnswer,
          isCorrect,
          explanation: question.explanation || ''
        });
      }

      const total = results.length;

      return res.status(200).json({
        score: {
          correct: correctCount,
          total,
          percent: total === 0 ? 0 : Math.round((correctCount / total) * 100)
        },
        results
      });
    } catch (error) {
      console.error('Error submitting quiz:', error);
      return res.status(500).json({ error: 'Internal server error' });
    }
  }
}

module.exports = new QuizController();
