/**
 * المسارات العامة: أي حد عنده اللينك يقدر يقرأ الأسئلة (من غير إجابات) ويسلّم.
 */

const express = require('express');
const router = express.Router();
const quizController = require('../controllers/quizController');

router.get('/questions', quizController.getQuestions);
router.post('/submit', quizController.submit);

module.exports = router;
