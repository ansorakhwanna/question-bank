/**
 * مسارات إدارة الأسئلة. كلها ورا requireAdmin، فمحتاجة تسجيل دخول.
 */

const express = require('express');
const router = express.Router();
const questionController = require('../controllers/questionController');
const requireAdmin = require('../middleware/requireAdmin');

// إضافة سؤال جديد
router.post('/add', requireAdmin, questionController.createQuestion);

// كل الأسئلة مع الإجابات (لوحة الإدارة)
router.get('/', requireAdmin, questionController.getQuestions);

// حذف سؤال
router.delete('/:id', requireAdmin, questionController.deleteQuestion);

module.exports = router;
