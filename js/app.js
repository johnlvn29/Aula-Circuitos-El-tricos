// Interações gerais de navegação, menu responsivo, trilha lateral e questionário das aulas
const menuToggle = document.getElementById('menuToggle');
const mainNav = document.getElementById('mainNav');

if (menuToggle && mainNav) {
  menuToggle.addEventListener('click', () => {
    const isOpen = mainNav.classList.toggle('open');
    menuToggle.setAttribute('aria-expanded', String(isOpen));
    menuToggle.textContent = isOpen ? '✕' : '☰';
  });

  mainNav.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      mainNav.classList.remove('open');
      menuToggle.setAttribute('aria-expanded', 'false');
      menuToggle.textContent = '☰';
    });
  });
}

const yearEl = document.getElementById('year');
if (yearEl) {
  yearEl.textContent = new Date().getFullYear();
}

const sidebarLinks = [...document.querySelectorAll('.unit-sidebar a')];
const sections = sidebarLinks
  .map((link) => document.querySelector(link.getAttribute('href')))
  .filter(Boolean);

if (sidebarLinks.length && sections.length) {
  window.addEventListener('scroll', () => {
    const scrollPos = window.scrollY + 140;
    let currentId = sections[0].id;

    sections.forEach((sec) => {
      if (scrollPos >= sec.offsetTop) {
        currentId = sec.id;
      }
    });

    sidebarLinks.forEach((link) => {
      link.classList.toggle('active', link.getAttribute('href') === `#${currentId}`);
    });
  }, { passive: true });
}

const checkButton = document.getElementById('checkAnswers');
const resetButton = document.getElementById('resetQuiz');
const quizResult = document.getElementById('quizResult');
const quizQuestions = [...document.querySelectorAll('.quiz-question')];

if (checkButton && quizQuestions.length) {
  checkButton.addEventListener('click', () => {
    let score = 0;
    let unanswered = false;

    quizQuestions.forEach((question) => {
      const selected = question.querySelector('input:checked');
      const feedback = question.querySelector('.feedback');
      const correctAnswer = question.dataset.answer;

      if (!selected) {
        unanswered = true;
        if (feedback) {
          feedback.textContent = 'Escolha uma alternativa para esta questão.';
          feedback.className = 'feedback incorrect';
        }
        return;
      }

      if (selected.value === correctAnswer) {
        score++;
        if (feedback) {
          feedback.textContent = `Correto! ${question.dataset.explanation}`;
          feedback.className = 'feedback correct';
        }
      } else {
        if (feedback) {
          feedback.textContent = `Incorreto. ${question.dataset.explanation}`;
          feedback.className = 'feedback incorrect';
        }
      }
    });

    if (unanswered) {
      if (quizResult) quizResult.textContent = 'Responda a todas as questões antes de conferir o resultado.';
      return;
    }

    if (quizResult) {
      quizResult.textContent = `Você acertou ${score} de ${quizQuestions.length} questões!`;
    }
    checkButton.hidden = true;
    if (resetButton) resetButton.hidden = false;
    const sendQuizButton = document.getElementById('sendQuizResult');
    if (sendQuizButton) sendQuizButton.hidden = false;
  });

  resetButton?.addEventListener('click', () => {
    quizQuestions.forEach((question) => {
      question.querySelectorAll('input').forEach((input) => { input.checked = false; });
      const feedback = question.querySelector('.feedback');
      if (feedback) {
        feedback.textContent = '';
        feedback.className = 'feedback';
      }
    });
    if (quizResult) quizResult.textContent = '';
    checkButton.hidden = false;
    resetButton.hidden = true;
    const sendQuizButton = document.getElementById('sendQuizResult');
    if (sendQuizButton) sendQuizButton.hidden = true;
  });
}
