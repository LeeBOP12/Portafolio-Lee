const nav = document.querySelector('.nav-links');
const menuToggle = document.querySelector('.menu-toggle');
const siteHeader = document.querySelector('.site-header');

const heroName = document.querySelector('.hero-name');
const heroNameLetters = [...document.querySelectorAll('.hero-name-letter')];
const heroNameCursor = document.querySelector('.hero-typing-cursor');
const reducedMotionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
let typingStarted = false;
let typingTimer;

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

menuToggle.addEventListener('click', () => {
  const isOpen = menuToggle.getAttribute('aria-expanded') === 'true';
  menuToggle.setAttribute('aria-expanded', String(!isOpen));
  menuToggle.setAttribute('aria-label', isOpen ? 'Abrir menú' : 'Cerrar menú');
  nav.classList.toggle('is-open', !isOpen);
  siteHeader.classList.toggle('menu-open', !isOpen);
  siteHeader.classList.remove('is-hidden');
});

function closeMobileMenu({ returnFocus = false } = {}) {
  nav.classList.remove('is-open');
  menuToggle.setAttribute('aria-expanded', 'false');
  menuToggle.setAttribute('aria-label', 'Abrir menú');
  siteHeader.classList.remove('menu-open');
  if (returnFocus) menuToggle.focus();
}

let lastHeaderScrollY = window.scrollY;
let lastHeaderDirection = 0;
let headerScrollQueued = false;

function applyHeaderScrollState(direction = 0) {
  const scrollY = window.scrollY;
  const menuOpen = menuToggle.getAttribute('aria-expanded') === 'true';
  const keyboardFocus = siteHeader.contains(document.activeElement);

  if (menuOpen || keyboardFocus) {
    siteHeader.classList.remove('is-hidden');
    siteHeader.classList.toggle('is-compact', scrollY > 64);
    return;
  }

  if (scrollY <= 64) {
    siteHeader.classList.remove('is-hidden', 'is-compact');
    return;
  }

  if (direction > 0) {
    siteHeader.classList.add('is-hidden');
    siteHeader.classList.remove('is-compact');
  } else if (direction < 0) {
    siteHeader.classList.remove('is-hidden');
    siteHeader.classList.add('is-compact');
  }
}

function scheduleHeaderScrollState() {
  if (headerScrollQueued) return;
  headerScrollQueued = true;
  requestAnimationFrame(() => {
    headerScrollQueued = false;
    const scrollY = window.scrollY;
    const delta = scrollY - lastHeaderScrollY;
    if (Math.abs(delta) >= 3) lastHeaderDirection = Math.sign(delta);
    applyHeaderScrollState(lastHeaderDirection);
    lastHeaderScrollY = scrollY;
  });
}

siteHeader.addEventListener('focusin', () => {
  siteHeader.classList.remove('is-hidden');
  siteHeader.classList.toggle('is-compact', window.scrollY > 64);
});
siteHeader.addEventListener('focusout', () => {
  window.setTimeout(() => {
    if (!siteHeader.contains(document.activeElement)) {
      applyHeaderScrollState(lastHeaderDirection);
    }
  }, 0);
});
window.addEventListener('scroll', scheduleHeaderScrollState, { passive: true });
applyHeaderScrollState(window.scrollY > 64 ? -1 : 0);

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && menuToggle.getAttribute('aria-expanded') === 'true') closeMobileMenu({ returnFocus: true });
});

nav.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', () => {
    closeMobileMenu();
  });
});

const projectCarousel = document.querySelector('[data-project-carousel]');
if (projectCarousel) {
  const projectTrack = projectCarousel.querySelector('[data-project-track]');
  const projectSlides = [...projectTrack.querySelectorAll('[data-project-card]')];
  const carouselControls = projectCarousel.querySelector('[data-carousel-controls]');
  const carouselIndicators = projectCarousel.querySelector('[data-carousel-indicators]');
  const previousProject = projectCarousel.querySelector('[data-carousel-previous]');
  const nextProject = projectCarousel.querySelector('[data-carousel-next]');
  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let projectIndicatorButtons = [];
  let interactionPause = false;
  let carouselVisible = false;
  let autoplayTimer;
  let interactionTimer;
  let scrollAnimationFrame = null;
  let originalScrollSnapType = null;

  const hasCarouselOverflow = () => projectTrack.scrollWidth > projectTrack.clientWidth + 2;
  const clearAutoplay = () => window.clearTimeout(autoplayTimer);

  function maxProjectStartIndex() {
    const firstCard = projectSlides[0];
    const trackStyle = getComputedStyle(projectTrack);
    const gap = parseFloat(trackStyle.columnGap) || 0;
    const step = firstCard.getBoundingClientRect().width + gap;
    const maxScroll = Math.max(0, projectTrack.scrollWidth - projectTrack.clientWidth);
    return step ? Math.round(maxScroll / step) : 0;
  }

  function buildIndicators() {
    const count = maxProjectStartIndex() + 1;
    if (projectIndicatorButtons.length === count) return;
    carouselIndicators.replaceChildren();
    projectIndicatorButtons = Array.from({ length: count }, (_, index) => {
      const indicator = document.createElement('button');
      indicator.className = 'carousel-indicator';
      indicator.type = 'button';
      indicator.setAttribute('aria-label', `Mostrar posición ${index + 1} de ${count}`);
      indicator.setAttribute('aria-pressed', 'false');
      indicator.addEventListener('click', () => {
        pauseAfterInteraction();
        goToProject(index);
      });
      carouselIndicators.append(indicator);
      return indicator;
    });
  }

  function scheduleAutoplay() {
    clearAutoplay();
    if (
      !hasCarouselOverflow() ||
      reducedMotionQuery.matches ||
      interactionPause ||
      !carouselVisible ||
      document.hidden
    ) return;

    autoplayTimer = window.setTimeout(() => {
      const positionCount = maxProjectStartIndex() + 1;
      goToProject((nearestProjectIndex() + 1) % positionCount);
    }, 6000);
  }

  function nearestProjectIndex() {
    const trackLeft = projectTrack.getBoundingClientRect().left;
    return projectSlides.reduce((nearestIndex, slide, index) => {
      const distance = Math.abs(slide.getBoundingClientRect().left - trackLeft);
      const nearestDistance = Math.abs(
        projectSlides[nearestIndex].getBoundingClientRect().left - trackLeft
      );
      return distance < nearestDistance ? index : nearestIndex;
    }, 0);
  }

  function pauseAfterInteraction() {
    interactionPause = true;
    window.clearTimeout(interactionTimer);
    interactionTimer = window.setTimeout(() => {
      interactionPause = false;
      scheduleAutoplay();
    }, 750);
    clearAutoplay();
  }

  function goToProject(index) {
    if (!hasCarouselOverflow() || projectSlides.length < 2) return;
    const positionCount = maxProjectStartIndex() + 1;
    const nextIndex = ((index % positionCount) + positionCount) % positionCount;
    if (nextIndex === nearestProjectIndex() && scrollAnimationFrame === null) return;
    const targetLeft = projectTrack.scrollLeft +
      projectSlides[nextIndex].getBoundingClientRect().left -
      projectTrack.getBoundingClientRect().left;
    if (scrollAnimationFrame !== null) window.cancelAnimationFrame(scrollAnimationFrame);
    if (reducedMotionQuery.matches) {
      scrollAnimationFrame = null;
      if (originalScrollSnapType !== null) {
        projectTrack.style.scrollSnapType = originalScrollSnapType;
        originalScrollSnapType = null;
      }
      projectTrack.scrollLeft = targetLeft;
      scheduleAutoplay();
      return;
    }
    if (originalScrollSnapType === null) originalScrollSnapType = projectTrack.style.scrollSnapType;
    projectTrack.style.scrollSnapType = 'none';
    const startLeft = projectTrack.scrollLeft;
    const distance = targetLeft - startLeft;
    const startTime = performance.now();
    const duration = 900;
    const animate = (now) => {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = (1 - Math.cos(Math.PI * progress)) / 2;
      projectTrack.scrollLeft = startLeft + distance * eased;
      if (progress < 1) scrollAnimationFrame = window.requestAnimationFrame(animate);
      else {
        scrollAnimationFrame = null;
        projectTrack.scrollLeft = targetLeft;
        projectTrack.style.scrollSnapType = originalScrollSnapType;
        originalScrollSnapType = null;
        scheduleAutoplay();
      }
    };
    scrollAnimationFrame = window.requestAnimationFrame(animate);
  }

  function updateArrowState() {
    previousProject.disabled = false;
    nextProject.disabled = false;
    const activeIndex = nearestProjectIndex();
    projectIndicatorButtons.forEach((indicator, index) => {
      indicator.classList.toggle('is-active', index === activeIndex);
      indicator.setAttribute('aria-pressed', String(index === activeIndex));
    });
  }

  function updateCarouselLayout() {
    const canScroll = hasCarouselOverflow();
    buildIndicators();
    carouselControls.hidden = !canScroll;
    carouselIndicators.hidden = !canScroll;
    projectTrack.tabIndex = canScroll ? 0 : -1;
    updateArrowState();
    if (!canScroll) clearAutoplay();
    else scheduleAutoplay();
  }

  previousProject.addEventListener('click', () => {
    pauseAfterInteraction();
    goToProject(nearestProjectIndex() - 1);
  });
  nextProject.addEventListener('click', () => {
    pauseAfterInteraction();
    goToProject(nearestProjectIndex() + 1);
  });
  projectIndicatorButtons.forEach((indicator, index) => {
    indicator.addEventListener('click', () => {
      pauseAfterInteraction();
      goToProject(index);
    });
  });
  projectTrack.addEventListener('pointerdown', pauseAfterInteraction, { passive: true });
  projectTrack.addEventListener('pointerup', scheduleAutoplay, { passive: true });
  projectTrack.addEventListener('pointercancel', scheduleAutoplay, { passive: true });
  projectCarousel.addEventListener('keydown', (event) => {
    if (['ArrowLeft', 'ArrowRight', 'Home', 'End', 'PageUp', 'PageDown'].includes(event.key)) {
      pauseAfterInteraction();
    }
  });
  projectTrack.addEventListener('wheel', pauseAfterInteraction, { passive: true });
  projectTrack.addEventListener('touchstart', pauseAfterInteraction, { passive: true });
  projectTrack.addEventListener('touchend', scheduleAutoplay, { passive: true });
  projectTrack.addEventListener('scroll', () => {
    updateArrowState();
    scheduleAutoplay();
  }, { passive: true });
  document.addEventListener('visibilitychange', scheduleAutoplay);
  reducedMotionQuery.addEventListener('change', (event) => {
    if (event.matches) {
      clearAutoplay();
      if (scrollAnimationFrame !== null) window.cancelAnimationFrame(scrollAnimationFrame);
      scrollAnimationFrame = null;
      if (originalScrollSnapType !== null) {
        projectTrack.style.scrollSnapType = originalScrollSnapType;
        originalScrollSnapType = null;
      }
    }
    scheduleAutoplay();
  });

  if ('IntersectionObserver' in window) {
    const carouselObserver = new IntersectionObserver(([entry]) => {
      carouselVisible = entry.isIntersecting;
      scheduleAutoplay();
    }, { threshold: 0.25 });
    carouselObserver.observe(projectCarousel);
  } else {
    carouselVisible = true;
  }

  if ('ResizeObserver' in window) {
    const resizeObserver = new ResizeObserver(updateCarouselLayout);
    resizeObserver.observe(projectTrack);
  } else {
    window.addEventListener('resize', updateCarouselLayout, { passive: true });
  }

  updateCarouselLayout();
}

const sectionLinks = [...document.querySelectorAll('.nav-links a')];

const toolMap = document.querySelector('[data-tool-map]');
if (toolMap) {
  const toolTrack = toolMap.querySelector('[data-tool-track]');
  const toolSlides = [...toolMap.querySelectorAll('[data-tool-slide]')];
  const toolProgress = toolMap.querySelector('[data-tool-progress]');
  const toolToggle = document.querySelector('[data-tool-toggle]');
  const toolReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const toolInterval = 5000;
  let toolIndex = 0;
  let toolTimer = null;
  let toolStartedAt = 0;
  let toolRemaining = toolInterval;
  let toolUserPaused = false;
  let toolMotionOptIn = false;
  let toolProgressFrame = null;

  function toolCanRun() {
    return !document.hidden && (!toolReducedMotion.matches || toolMotionOptIn) && !toolUserPaused;
  }

  function setToolControlLabel() {
    const running = toolCanRun();
    toolToggle.setAttribute('aria-pressed', String(!running));
    toolToggle.textContent = running
      ? 'Pausar rotación'
      : (toolReducedMotion.matches && !toolMotionOptIn ? 'Activar rotación' : 'Reanudar rotación');
  }

  function setToolSlide(index) {
    toolIndex = (index + toolSlides.length) % toolSlides.length;
    toolTrack.style.transform = `translateX(-${toolIndex * 100}%)`;
    toolSlides.forEach((slide, slideIndex) => {
      slide.setAttribute('aria-hidden', String(slideIndex !== toolIndex));
    });
  }

  function stopToolTimer({ preserveProgress = true } = {}) {
    window.clearTimeout(toolTimer);
    toolTimer = null;
    if (toolProgressFrame !== null) {
      window.cancelAnimationFrame(toolProgressFrame);
      toolProgressFrame = null;
    }
    if (preserveProgress && toolStartedAt) {
      toolRemaining = Math.max(0, toolRemaining - (performance.now() - toolStartedAt));
    }
    const elapsed = 1 - (toolRemaining / toolInterval);
    toolProgress.style.transition = 'none';
    toolProgress.style.transform = `scaleX(${Math.min(1, Math.max(0, elapsed))})`;
    toolStartedAt = 0;
  }

  function startToolTimer() {
    window.clearTimeout(toolTimer);
    if (!toolCanRun()) {
      setToolControlLabel();
      return;
    }
    if (toolRemaining <= 0 || toolRemaining > toolInterval) toolRemaining = toolInterval;
    toolStartedAt = performance.now();
    toolProgress.style.transition = 'none';
    toolProgress.style.transform = `scaleX(${1 - toolRemaining / toolInterval})`;
    toolProgressFrame = window.requestAnimationFrame(() => {
      toolProgressFrame = null;
      toolProgress.style.transition = `transform ${toolRemaining}ms linear`;
      toolProgress.style.transform = 'scaleX(1)';
    });
    toolTimer = window.setTimeout(() => {
      toolTimer = null;
      setToolSlide(toolIndex + 1);
      toolRemaining = toolInterval;
      startToolTimer();
    }, toolRemaining);
    setToolControlLabel();
  }

  function syncToolAutoplay() {
    if (toolCanRun()) {
      if (toolTimer === null) startToolTimer();
    } else {
      stopToolTimer();
      setToolControlLabel();
    }
  }

  toolToggle.addEventListener('click', () => {
    if (toolReducedMotion.matches && !toolMotionOptIn) {
      toolMotionOptIn = true;
      toolUserPaused = false;
    } else {
      toolUserPaused = toolCanRun();
    }
    syncToolAutoplay();
  });
  toolReducedMotion.addEventListener('change', (event) => {
    if (event.matches) {
      toolMotionOptIn = false;
      toolUserPaused = false;
    }
    syncToolAutoplay();
  });
  document.addEventListener('visibilitychange', syncToolAutoplay);
  setToolSlide(0);
  syncToolAutoplay();
}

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
  const background = getComputedStyle(activeSection).backgroundColor.match(/\d+(?:\.\d+)?/g)?.map(Number) ?? [16, 23, 37];
  const luminance = (background[0] * 0.2126) + (background[1] * 0.7152) + (background[2] * 0.0722);
  siteHeader.classList.toggle('is-light', luminance > 150);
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
  const revealItems = document.querySelectorAll('.section-heading, .about-copy, .about-avatar, .about-highlights, .project-card, .tools-heading-row, .tool-map, .contact-main');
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
