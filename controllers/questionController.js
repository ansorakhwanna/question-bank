/**
 * Question Bank Controller - Admin side (add / list / delete).
 *
 * Field names here match models/Question.js:
 *   questionText, college, department, course,
 *   options: [{ optionText, isCorrect }], correctAnswer, explanation,
 *   difficultyLevel, tags
 *
 * The first draft of this file used text / category / difficulty, which the
 * schema does not define. Those names are still accepted as aliases so old
 * clients keep working, but new code should send the schema names.
 *
 * كل الدوال هنا محمية بـ requireAdmin في routes/questionRoutes.js.
 */

const Question = require('../models/Question');

const OPTION_FIELDS = ['option1', 'option2', 'option3', 'option4'];

// Accepts [{ optionText, isCorrect }], ['a', 'b', ...], or option1..option4 fields.
function normalizeOptions(body) {
  let raw = body.options;

  if (!Array.isArray(raw) || raw.length === 0) {
    raw = OPTION_FIELDS.map((key) => body[key]);
  }
  if (!Array.isArray(raw)) return [];

  return raw
    .map((item) => {
      if (typeof item === 'string') return { optionText: item.trim(), isCorrect: false };
      if (item && typeof item === 'object') {
        const text = item.optionText ?? item.text ?? '';
        return { optionText: String(text).trim(), isCorrect: item.isCorrect === true };
      }
      return null;
    })
    .filter((option) => option && option.optionText !== '');
}

// The form's <select> sends the option index (0-based). The schema stores the
// answer text, so an index is translated to the matching option's text and
// isCorrect is set on that option.
function resolveCorrectAnswer(options, value) {
  if (value === undefined || value === null) return null;
  const raw = String(value).trim();
  if (raw === '') return null;

  if (/^\d+$/.test(raw) && options.length > 0) {
    const chosen = options[Number(raw)];
    if (chosen) {
      options.forEach((option) => { option.isCorrect = option === chosen; });
      return chosen.optionText;
    }
  }

  const match = options.find((option) => option.optionText === raw);
  if (match) {
    options.forEach((option) => { option.isCorrect = option === match; });
    return match.optionText;
  }

  return raw;
}

function buildFilter(query) {
  const { college, department, course, category, difficultyLevel, difficulty, tag } = query;
  const filter = {};
  if (college) filter.college = college;
  if (department) filter.department = department;
  if (course || category) filter.course = course || category;
  if (difficultyLevel || difficulty) filter.difficultyLevel = difficultyLevel || difficulty;
  if (tag) filter.tags = tag;
  return filter;
}

function parseLimit(value, fallback = 50, max = 200) {
  const parsed = parseInt(value, 10);
  if (Number.isNaN(parsed)) return fallback;
  return Math.min(Math.max(parsed, 1), max);
}

class QuestionController {
  async createQuestion(req, res) {
    try {
      const body = req.body || {};

      const questionText = (body.questionText ?? body.text ?? '').trim();
      const college = (body.college ?? '').trim();
      const department = (body.department ?? '').trim();
      const course = (body.course ?? body.category ?? '').trim();

      const options = normalizeOptions(body);
      const correctAnswer = resolveCorrectAnswer(options, body.correctAnswer);

      const missing = [];
      if (!questionText) missing.push('questionText');
      if (!college) missing.push('college');
      if (!department) missing.push('department');
      if (!course) missing.push('course');
      if (!correctAnswer) missing.push('correctAnswer');

      if (missing.length > 0) {
        return res.status(400).json({
          error: 'Missing required fields.',
          missing,
          hint: 'The schema requires college, department, course and questionText, plus correctAnswer.'
        });
      }

      if (options.length < 2) {
        return res.status(400).json({
          error: 'Not enough options.',
          message: 'السؤال محتاج اختيارين على الأقل.'
        });
      }

      const newQuestion = new Question({
        college,
        department,
        course,
        questionText,
        options,
        correctAnswer,
        explanation: body.explanation,
        difficultyLevel: body.difficultyLevel ?? body.difficulty,
        tags: Array.isArray(body.tags)
          ? body.tags
          : (typeof body.tags === 'string' ? body.tags.split(',').map((t) => t.trim()).filter(Boolean) : [])
      });

      const savedQuestion = await newQuestion.save();
      return res.status(201).json({ message: 'Question created successfully', data: savedQuestion });
    } catch (error) {
      if (error.name === 'ValidationError') {
        return res.status(400).json({
          error: 'Validation failed',
          details: Object.values(error.errors).map((e) => ({ field: e.path, message: e.message }))
        });
      }
      console.error('Error creating question:', error);
      return res.status(500).json({ error: 'Internal server error' });
    }
  }

  // نسخة المسؤول: بترجع الإجابات الصح كمان، عشان كده محمية.
  async getQuestions(req, res) {
    try {
      const limit = parseLimit(req.query.limit, 50, 200);
      const questions = await Question.find(buildFilter(req.query))
        .limit(limit)
        .sort({ createdAt: -1 });

      const total = await Question.countDocuments(buildFilter(req.query));

      return res.status(200).json({ count: questions.length, total, data: questions });
    } catch (error) {
      console.error('Error retrieving questions:', error);
      return res.status(500).json({ error: 'Internal server error' });
    }
  }

  async deleteQuestion(req, res) {
    try {
      const { id } = req.params;
      if (!require('mongoose').Types.ObjectId.isValid(id)) {
        return res.status(400).json({ error: 'Invalid question id' });
      }

      const deleted = await Question.findByIdAndDelete(id);
      if (!deleted) {
        return res.status(404).json({ error: 'Question not found' });
      }

      return res.status(200).json({ message: 'Question deleted', id });
    } catch (error) {
      console.error('Error deleting question:', error);
      return res.status(500).json({ error: 'Internal server error' });
    }
  }
}

module.exports = new QuestionController();
module.exports.normalizeOptions = normalizeOptions;
module.exports.resolveCorrectAnswer = resolveCorrectAnswer;
