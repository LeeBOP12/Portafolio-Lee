const nav = document.querySelector('.nav-links');
const menuToggle = document.querySelector('.menu-toggle');

const heroName = document.querySelector('.hero-name');
const heroNameLetters = [...document.querySelectorAll('.hero-name-letter')];
const heroNameCursor = document.querySelector('.hero-typing-cursor');
const reducedMotionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
let soundEnabled = false;
let soundUnlocked = false;
let soundResumePending = false;
let typingStarted = false;
let typingTimer;
let typingAudioContext;
let keyboardNoiseBuffer;

function getTypingAudioContext() {
  const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextConstructor) return null;
  typingAudioContext ||= new AudioContextConstructor();
  if (!keyboardNoiseBuffer) {
    const sampleRate = typingAudioContext.sampleRate;
    keyboardNoiseBuffer = typingAudioContext.createBuffer(1, Math.ceil(sampleRate * 0.035), sampleRate);
    const samples = keyboardNoiseBuffer.getChannelData(0);
    for (let sample = 0; sample < samples.length; sample += 1) {
      samples[sample] = Math.random() * 2 - 1;
    }
  }
  return typingAudioContext;
}

function playKeyboardTap() {
  if (!soundEnabled || !typingAudioContext || !keyboardNoiseBuffer) return;
  const now = typingAudioContext.currentTime;
  const source = typingAudioContext.createBufferSource();
  const filter = typingAudioContext.createBiquadFilter();
  const envelope = typingAudioContext.createGain();
  source.buffer = keyboardNoiseBuffer;
  filter.type = 'bandpass';
  filter.frequency.value = 1850 + Math.random() * 550;
  filter.Q.value = 0.72;
  envelope.gain.setValueAtTime(0.0001, now);
  envelope.gain.exponentialRampToValueAtTime(0.014, now + 0.003);
  envelope.gain.exponentialRampToValueAtTime(0.0001, now + 0.035);
  source.connect(filter);
  filter.connect(envelope);
  envelope.connect(typingAudioContext.destination);
  source.start(now);
  source.stop(now + 0.04);
}

function showCompleteName() {
  window.clearTimeout(typingTimer);
  heroName?.classList.remove('is-typing');
  heroNameLetters.forEach((letter) => letter.classList.add('is-written'));
  heroNameCursor?.classList.remove('is-visible');
}

function positionNameCursor(letter) {
  if (!heroName || !heroNameCursor || !letter) return;
  const nameBounds = heroName.getBoundingClientRect();
  const letterBounds = letter.getBoundingClientRect();
  const cursorHeight = heroNameCursor.getBoundingClientRect().height;
  heroNameCursor.style.left = `${letterBounds.right - nameBounds.left}px`;
  heroNameCursor.style.top = `${letterBounds.top - nameBounds.top + (letterBounds.height - cursorHeight) / 2}px`;
}

function startNameWriting() {
  if (!heroName || !heroNameCursor || !heroNameLetters.length || typingStarted) return;
  typingStarted = true;
  if (reducedMotionPreference.matches) {
    showCompleteName();
    return;
  }
  heroName.classList.add('is-typing');
  let letterIndex = 0;
  const writeNextLetter = () => {
    if (letterIndex >= heroNameLetters.length) {
      heroName.classList.remove('is-typing');
      typingTimer = window.setTimeout(() => heroNameCursor.classList.remove('is-visible'), 650);
      return;
    }
    const letter = heroNameLetters[letterIndex++];
    letter.classList.add('is-written');
    positionNameCursor(letter);
    heroNameCursor.classList.add('is-visible');
    if (soundEnabled) playKeyboardTap();
    typingTimer = window.setTimeout(writeNextLetter, 86);
  };
  writeNextLetter();
}

if (heroName && heroNameCursor && heroNameLetters.length) {
  if (reducedMotionPreference.matches) showCompleteName();
  else startNameWriting();
  reducedMotionPreference.addEventListener('change', (event) => {
    if (event.matches) showCompleteName();
  });
}

function enableSoundFromUserGesture() {
  if (soundUnlocked || soundResumePending) return;
  const context = getTypingAudioContext();
  if (!context) {
    soundUnlocked = true;
    document.removeEventListener('pointerdown', enableSoundFromUserGesture, true);
    document.removeEventListener('keydown', enableSoundFromUserGesture, true);
    return;
  }
  soundResumePending = true;
  context.resume().then(() => {
    soundResumePending = false;
    if (context.state !== 'running' || soundUnlocked) return;
    soundUnlocked = true;
    soundEnabled = true;
    document.removeEventListener('pointerdown', enableSoundFromUserGesture, true);
    document.removeEventListener('keydown', enableSoundFromUserGesture, true);
  }).catch(() => { soundResumePending = false; });
}
document.addEventListener('pointerdown', enableSoundFromUserGesture, { capture: true });
document.addEventListener('keydown', enableSoundFromUserGesture, { capture: true });
menuToggle.addEventListener('click', () => {
  const isOpen = menuToggle.getAttribute('aria-expanded') === 'true';
  menuToggle.setAttribute('aria-expanded', String(!isOpen));
  menuToggle.setAttribute('aria-label', isOpen ? 'Abrir menú' : 'Cerrar menú');
  nav.classList.toggle('is-open', !isOpen);
});

function closeMobileMenu({ returnFocus = false } = {}) {
  nav.classList.remove('is-open');
  menuToggle.setAttribute('aria-expanded', 'false');
  menuToggle.setAttribute('aria-label', 'Abrir menú');
  if (returnFocus) menuToggle.focus();
}

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && menuToggle.getAttribute('aria-expanded') === 'true') closeMobileMenu({ returnFocus: true });
});

nav.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', () => {
    closeMobileMenu();
  });
});

const filterButtons = [...document.querySelectorAll('.filter-button')];
const projectCards = [...document.querySelectorAll('.project-card')];
filterButtons.forEach((button) => {
  button.addEventListener('click', () => {
    if (button.disabled) return;
    const selected = button.dataset.filter;
    filterButtons.forEach((item) => {
      const active = item === button;
      item.classList.toggle('is-active', active);
      item.setAttribute('aria-pressed', String(active));
    });
    projectCards.forEach((card) => {
      card.hidden = selected !== 'todos' && card.dataset.category !== selected;
    });
  });
});

const projectDetails = {
  lhs: {
    number: 'PROFESIONAL',
    title: 'LHS NOVAINFRA S.A.C.',
    type: 'Sitio web profesional',
    problem: 'Por confirmar con el alcance del proyecto.',
    solution: 'Sitio web publicado para LHS NOVAINFRA S.A.C.',
    participation: 'Por confirmar.',
    technologies: [],
    visual: 'Vista conceptual; captura real pendiente.',
    url: 'https://lhsnovainfra.com/'
  },
  sol: {
    number: 'ACADÉMICO',
    title: 'Sistema Sol de Shirán',
    type: 'Sistema de gestión de reservas e ingresos',
    problem: 'Alcance específico por confirmar.',
    solution: 'Sistema académico para gestionar reservas e ingresos.',
    participation: 'Por confirmar.',
    technologies: [],
    visual: 'Representación conceptual; captura real pendiente.'
  },
  ecommerce: {
    number: 'ACADÉMICO',
    title: 'Aplicación E-commerce con microservicios',
    type: 'Aplicación de comercio electrónico',
    problem: 'Por confirmar con los objetivos del proyecto.',
    solution: 'Aplicación planteada con arquitectura de microservicios.',
    participation: 'Por confirmar.',
    technologies: [],
    visual: 'Diagrama conceptual; arquitectura real pendiente de confirmar.'
  }
};

const dialog = document.querySelector('.project-dialog');
const dialogTitle = document.querySelector('#dialog-title');
const dialogNumber = document.querySelector('#dialog-number');
const dialogContent = document.querySelector('#dialog-content');
const closeDialog = document.querySelector('.dialog-close');
let lastOpenButton;

function renderTechnology(technology) {
  const logo = technology.logo
    ? `<img src="assets/technologies/${technology.logo}" alt="" aria-hidden="true">`
    : '';
  return `<span class="tech-chip">${logo}<span>${technology.name}</span></span>`;
}

document.querySelectorAll('[data-open-project]').forEach((button) => {
  button.addEventListener('click', () => {
    const project = projectDetails[button.dataset.openProject];
    if (!project) return;
    lastOpenButton = button;
    dialogNumber.textContent = project.number;
    dialogTitle.textContent = project.title;
    const technologies = project.technologies.length
      ? project.technologies.map(renderTechnology).join('')
      : '<p class="detail-pending">Tecnologías por confirmar.</p>';
    const publishedLink = project.url
      ? `<p><a href="${project.url}" target="_blank" rel="noopener noreferrer">Visitar sitio publicado ↗</a></p>`
      : '<p class="detail-pending">Repositorio o demostración: pendiente de confirmar.</p>';
    dialogContent.innerHTML = `
      <div class="detail-grid">
        <section><h3>Tipo</h3><p>${project.type}</p></section>
        <section><h3>Problema</h3><p>${project.problem}</p></section>
        <section><h3>Solución</h3><p>${project.solution}</p></section>
        <section><h3>Mi participación</h3><p>${project.participation}</p></section>
      </div>
      <section><h3>Tecnologías</h3><div class="detail-techs">${technologies}</div></section>
      <section><h3>Material visual</h3><p>${project.visual}</p></section>
      ${publishedLink}
    `;
    dialog.showModal();
    closeDialog.focus();
  });
});

closeDialog.addEventListener('click', () => dialog.close());
dialog.addEventListener('click', (event) => {
  if (event.target === dialog) dialog.close();
});
dialog.addEventListener('close', () => lastOpenButton?.focus());

const sectionLinks = [...document.querySelectorAll('.nav-links a')];
const observedSections = sectionLinks
  .map((link) => document.querySelector(link.getAttribute('href')))
  .filter(Boolean);

function updateActiveNavigation() {
  if (!observedSections.length) return;
  const activationLine = window.scrollY + Math.min(window.innerHeight * 0.38, 280);
  let activeSection = observedSections[0];
  observedSections.forEach((section) => {
    if (section.getBoundingClientRect().top + window.scrollY <= activationLine) {
      activeSection = section;
    }
  });
  if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4) {
    activeSection = observedSections[observedSections.length - 1];
  }
  sectionLinks.forEach((link) => {
    const active = link.getAttribute('href') === `#${activeSection.id}`;
    link.classList.toggle('is-current', active);
    if (active) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}

let navUpdateQueued = false;
function scheduleNavigationUpdate() {
  if (navUpdateQueued) return;
  navUpdateQueued = true;
  requestAnimationFrame(() => {
    navUpdateQueued = false;
    updateActiveNavigation();
  });
}
window.addEventListener('scroll', scheduleNavigationUpdate, { passive: true });
window.addEventListener('resize', scheduleNavigationUpdate);
window.addEventListener('hashchange', scheduleNavigationUpdate);
window.addEventListener('pageshow', updateActiveNavigation);
updateActiveNavigation();

if ('IntersectionObserver' in window) {
  const revealItems = document.querySelectorAll('.section-heading, .about-copy, .about-highlights, .project-card, .tool-group, .learning-strip, .contact-main');
  revealItems.forEach((item) => item.classList.add('reveal'));
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.12 });
  revealItems.forEach((item) => revealObserver.observe(item));
}
