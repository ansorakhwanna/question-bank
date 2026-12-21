/**
 * صفحة الطالب.
 * بتقرأ الأسئلة من /api/quiz/questions (من غير إجابات)،
 * وبتبعت الإجابات لـ /api/quiz/submit، والتصحيح بيحصل على السيرفر.
 */

const quizSection = document.getElementById('quiz-section');
const quizList = document.getElementById('quiz-list');
const quizStatus = document.getElementById('quiz-status');
const submitStatus = document.getElementById('submit-status');
const submitBtn = document.getElementById('submit-quiz');

const resultSection = document.getElementById('result-section');
const scoreNumber = document.getElementById('score-number');
const scoreLine = document.getElementById('score-line');
const reviewList = document.getElementById('review-list');
const retryBtn = document.getElementById('retry');

let questions = [];
let confirmedPartial = false;

function setStatus(el, message, kind) {
  el.textContent = message || '';
  el.className = 'status' + (kind ? ' ' + kind : '');
}

function renderQuestions() {
  quizList.innerHTML = '';

  if (!questions.length) {
    const empty = document.createElement('div');
    empty.className = 'card';
    empty.innerHTML = '<p class="empty">مفيش أسئلة متاحة حاليًا.</p>';
    quizList.appendChild(empty);
    submitBtn.disabled = true;
    return;
  }

  questions.forEach((question, index) => {
    const card = document.createElement('fieldset');
    card.className = 'question';

    const legend = document.createElement('legend');
    legend.textContent = `${index + 1}. ${question.questionText}`;
    card.appendChild(legend);

    const meta = document.createElement('p');
    meta.className = 'q-meta';
    meta.textContent = [question.college, question.department, question.course, question.difficultyLevel]
      .filter(Boolean)
      .join(' · ');
    card.appendChild(meta);

    question.options.forEach((option) => {
      const label = document.createElement('label');
      label.className = 'option';

      const input = document.createElement('input');
      input.type = 'radio';
      input.name = `q-${question.id}`;
      input.value = String(option.index);
      input.dataset.questionId = question.id;

      const text = document.createElement('span');
      text.textContent = option.optionText;

      input.addEventListener('change', () => {
        card.querySelectorAll('.option').forEach((el) => el.classList.remove('selected'));
        label.classList.add('selected');
        confirmedPartial = false;
        submitBtn.textContent = 'تسليم الإجابات';
        setStatus(submitStatus, '', '');
      });

      label.appendChild(input);
      label.appendChild(text);
      card.appendChild(label);
    });

    quizList.appendChild(card);
  });
}

function collectAnswers() {
  return questions
    .map((question) => {
      const checked = document.querySelector(`input[name="q-${question.id}"]:checked`);
      if (!checked) return null;
      return { questionId: question.id, optionIndex: Number(checked.value) };
    })
    .filter(Boolean);
}

function renderResults(payload) {
  const { score, results } = payload;

  // بنكتبها بالعربي عشان الأرقام والشرطة (/) ميتقلبوش مع اتجاه النص من اليمين للشمال
  scoreNumber.innerHTML = `${score.correct} من ${score.total} <small>(${score.percent}%)</small>`;
  scoreLine.textContent = score.percent === 100
    ? 'كل الإجابات صح. تمام.'
    : `إجابات صح ${score.correct} من ${score.total}.`;

  reviewList.innerHTML = '';

  results.forEach((result, index) => {
    const item = document.createElement('div');
    item.className = 'review-item ' + (result.isCorrect ? 'correct' : 'wrong');

    const head = document.createElement('div');
    head.className = 'review-head';

    const title = document.createElement('h3');
    title.textContent = `${index + 1}. ${result.questionText}`;

    const pill = document.createElement('span');
    pill.className = 'pill ' + (result.isCorrect ? 'ok' : 'bad');
    pill.textContent = result.isCorrect ? 'صح' : 'غلط';

    head.appendChild(title);
    head.appendChild(pill);
    item.appendChild(head);

    const yourChoice = result.options.find((option) => option.index === result.yourIndex);
    const yourLine = document.createElement('p');
    yourLine.className = 'review-line ' + (result.isCorrect ? 'correct-answer' : 'wrong-answer');
    yourLine.innerHTML = '<strong>إجابتك:</strong> ' + (yourChoice ? escapeHtml(yourChoice.optionText) : 'مفيش إجابة');
    item.appendChild(yourLine);

    if (!result.isCorrect) {
      const correctLine = document.createElement('p');
      correctLine.className = 'review-line correct-answer';
      correctLine.innerHTML = '<strong>الإجابة الصح:</strong> ' + escapeHtml(result.correctOptionText || '—');
      item.appendChild(correctLine);
    }

    if (result.explanation) {
      const explanation = document.createElement('p');
      explanation.className = 'explanation';
      explanation.textContent = result.explanation;
      item.appendChild(explanation);
    }

    reviewList.appendChild(item);
  });

  quizSection.classList.add('hidden');
  resultSection.classList.remove('hidden');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function loadQuestions() {
  setStatus(quizStatus, 'بجيب الأسئلة...', '');

  try {
    const response = await fetch('/api/quiz/questions?limit=20');
    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const payload = await response.json();
    questions = payload.data || [];
    renderQuestions();
    setStatus(quizStatus, questions.length ? `عدد الأسئلة: ${questions.length}` : '', '');
  } catch (error) {
    setStatus(quizStatus, `مش قادر أجيب الأسئلة: ${error.message}`, 'error');
    submitBtn.disabled = true;
  }
}

submitBtn.addEventListener('click', async () => {
  const answers = collectAnswers();

  if (answers.length === 0) {
    setStatus(submitStatus, 'اختار إجابة واحدة على الأقل الأول.', 'error');
    return;
  }

  if (answers.length < questions.length && !confirmedPartial) {
    confirmedPartial = true;
    submitBtn.textContent = 'تأكيد التسليم';
    setStatus(submitStatus, `فيه ${questions.length - answers.length} سؤال من غير إجابة وهيتحسبوا غلط. اضغط تاني لو عايز تسلّم.`, 'error');
    return;
  }

  submitBtn.disabled = true;
  setStatus(submitStatus, 'بصحّح...', '');

  try {
    const response = await fetch('/api/quiz/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ answers })
    });

    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(payload.message || payload.error || `HTTP ${response.status}`);

    renderResults(payload);
  } catch (error) {
    setStatus(submitStatus, `مش قادر أسلّم: ${error.message}`, 'error');
    submitBtn.disabled = false;
  }
});

retryBtn.addEventListener('click', () => window.location.reload());

loadQuestions();
