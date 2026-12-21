const mongoose = require('mongoose');

// Option Schema for Multiple Choice Questions
const optionSchema = new mongoose.Schema({
  optionText: { type: String, required: true },
  isCorrect: { type: Boolean, required: true, default: false }
});

// Question Schema
const questionSchema = new mongoose.Schema({
  college: { type: String, required: true, index: true },
  department: { type: String, required: true, index: true },
  course: { type: String, required: true, index: true },
  questionText: { type: String, required: true },
  options: [optionSchema],
  correctAnswer: { type: String, required: true },
  explanation: { type: String },
  difficultyLevel: {
    type: String,
    enum: ['سهل', 'متوسط', 'صعب', 'Easy', 'Medium', 'Hard'],
    default: 'متوسط'
  },
  tags: [{ type: String, index: true }]
}, {
  timestamps: true
});

module.exports = mongoose.model('Question', questionSchema);
