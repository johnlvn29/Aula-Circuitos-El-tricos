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

// O questionário é corrigido e enviado pelo módulo Firebase.
const topicQuizForm = document.getElementById('topicQuizForm');
const resetButton = document.getElementById('resetQuiz');

if (topicQuizForm) {
  topicQuizForm.addEventListener('submit', (event) => {
    event.preventDefault();
  });

  resetButton?.addEventListener('click', () => {
    topicQuizForm.reset();
    topicQuizForm.querySelectorAll('.feedback').forEach((feedback) => {
      feedback.textContent = '';
      feedback.className = 'feedback';
    });
    const result = document.getElementById('quizResult');
    const saveFeedback = document.getElementById('quizSaveFeedback');
    if (result) result.textContent = '';
    if (saveFeedback) saveFeedback.textContent = '';
    const submitButton = topicQuizForm.querySelector('button[type="submit"]');
    if (submitButton) {
      submitButton.hidden = false;
      submitButton.disabled = false;
      submitButton.textContent = 'Conferir e enviar';
    }
    resetButton.hidden = true;
  });
}
