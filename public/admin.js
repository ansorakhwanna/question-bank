/**
 * لوحة الإدارة: تسجيل دخول + إضافة أسئلة + عرض/حذف.
 * الحماية الحقيقية على السيرفر (/api/admin/questions بيرجع 401 من غير جلسة)،
 * وإخفاء الشاشات هنا لتنظيم الواجهة بس.
 */

const loginView = document.getElementById('login-view');
const adminView = document.getElementById('admin-view');
const loginForm = document.getElementById('login-form');
const loginStatus = document.getElementById('login-status');
const loginBtn = document.getElementById('login-btn');
const logoutBtn = document.getElementById('logout-btn');

const questionForm = document.getElementById('question-form');
const formStatus = document.getElementById('form-status');
const saveBtn = document.getElementById('save-btn');
const listEl = document.getElementById('questions-list');
const listSub = document.getElementById('list-sub');

function setStatus(el, message, kind) {
  el.textContent = message || '';
  el.className = 'status' + (kind ? ' ' + kind : '');
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function showLogin() {
  loginView.classList.remove('hidden');
  adminView.classList.add('hidden');
  logoutBtn.classList.add('hidden');
}

function showAdmin() {
  loginView.classList.add('hidden');
  adminView.classList.remove('hidden');
  logoutBtn.classList.remove('hidden');
  loadQuestions();
}

async function checkSession() {
  try {
    const response = await fetch('/api/auth/me');
    const payload = await response.json();
    if (payload.authenticated) showAdmin();
    else showLogin();
  } catch (error) {
    showLogin();
    setStatus(loginStatus, 'مش قادر أتصل بالسيرفر.', 'error');
  }
}

loginForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const password = document.getElementById('password').value;

  loginBtn.disabled = true;
  setStatus(loginStatus, 'بدخل...', '');

  try {
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password })
    });

    const payload = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(payload.message || 'الباسورد غلط.');
    }

    loginForm.reset();
    setStatus(loginStatus, '', '');
    showAdmin();
  } catch (error) {
    setStatus(loginStatus, error.message, 'error');
  } finally {
    loginBtn.disabled = false;
  }
});

logoutBtn.addEventListener('click', async () => {
  await fetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
  showLogin();
});

questionForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  const value = (id) => document.getElementById(id).value.trim();

  const payload = {
    questionText: value('question-text'),
    college: value('college'),
    department: value('department'),
    course: value('course'),
    difficultyLevel: value('difficulty'),
    explanation: value('explanation'),
    options: [value('option-1'), value('option-2'), value('option-3'), value('option-4')],
    correctAnswer: Number(value('correct-answer'))
  };

  saveBtn.disabled = true;
  setStatus(formStatus, 'بحفظ...', '');

  try {
    const response = await fetch('/api/admin/questions/add', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    const data = await response.json().catch(() => ({}));

    if (response.status === 401) {
      showLogin();
      setStatus(loginStatus, 'الجلسة انتهت. سجّل دخول تاني.', 'error');
      return;
    }

    if (!response.ok) {
      const missing = data.missing ? ` (${data.missing.join(', ')})` : '';
      throw new Error(`${data.error || `HTTP ${response.status}`}${missing}`);
    }

    questionForm.reset();
    setStatus(formStatus, 'تم حفظ السؤال.', 'ok');
    await loadQuestions();
  } catch (error) {
    setStatus(formStatus, `مش قادر أحفظ السؤال: ${error.message}`, 'error');
  } finally {
    saveBtn.disabled = false;
  }
});

async function loadQuestions() {
  try {
    const response = await fetch('/api/admin/questions?limit=100');

    if (response.status === 401) {
      showLogin();
      return;
    }
    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const payload = await response.json();
    renderQuestions(payload.data || []);
    listSub.textContent = `الإجمالي: ${payload.total ?? payload.count ?? 0} سؤال.`;
  } catch (error) {
    listEl.innerHTML = `<p class="empty">مش قادر أجيب الأسئلة: ${escapeHtml(error.message)}</p>`;
  }
}

function renderQuestions(questions) {
  listEl.innerHTML = '';

  if (!questions.length) {
    listEl.innerHTML = '<p class="empty">لا توجد أسئلة مضافة بعد.</p>';
    return;
  }

  questions.forEach((question, index) => {
    const item = document.createElement('div');
    item.className = 'admin-item';

    const title = document.createElement('h3');
    title.textContent = `${index + 1}. ${question.questionText}`;
    item.appendChild(title);

    const meta = document.createElement('p');
    meta.className = 'q-meta';
    meta.textContent = [question.college, question.department, question.course, question.difficultyLevel]
      .filter(Boolean)
      .join(' · ');
    item.appendChild(meta);

    const ul = document.createElement('ul');
    (question.options || []).forEach((option) => {
      const li = document.createElement('li');
      li.textContent = option.optionText;
      if (option.isCorrect || option.optionText === question.correctAnswer) {
        li.className = 'correct';
        const tag = document.createElement('span');
        tag.className = 'tag';
        tag.textContent = 'الإجابة الصح';
        li.appendChild(tag);
      }
      ul.appendChild(li);
    });
    item.appendChild(ul);

    if (question.explanation) {
      const explanation = document.createElement('p');
      explanation.className = 'explanation';
      explanation.textContent = question.explanation;
      item.appendChild(explanation);
    }

    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'btn danger';
    deleteBtn.type = 'button';
    deleteBtn.textContent = 'حذف';
    deleteBtn.addEventListener('click', async () => {
      if (deleteBtn.dataset.confirm !== '1') {
        deleteBtn.dataset.confirm = '1';
        deleteBtn.textContent = 'تأكيد الحذف؟';
        return;
      }

      deleteBtn.disabled = true;
      try {
        const response = await fetch(`/api/admin/questions/${question.id || question._id}`, { method: 'DELETE' });
        if (response.status === 401) {
          showLogin();
          return;
        }
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        await loadQuestions();
      } catch (error) {
        deleteBtn.disabled = false;
        deleteBtn.textContent = 'حذف';
        deleteBtn.dataset.confirm = '';
      }
    });

    item.appendChild(deleteBtn);
    listEl.appendChild(item);
  });
}

checkSession();
