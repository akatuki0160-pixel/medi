(() => {
  const hero = document.querySelector('.hero--home');
  if (!hero) return;

  const slides = Array.from(hero.querySelectorAll('.hero-slide'));
  const picker = hero.querySelector('.hero-indicators');
  const playback = hero.querySelector('.hero-playback');
  if (!picker || !playback) return;
  const indicators = Array.from(picker.querySelectorAll('button'));
  if (slides.length < 2 || slides.length !== indicators.length) return;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let current = 0;
  let requested = 0;
  let sliding = false;
  let paused = false;
  let timer;
  let touchStart = null;

  function show(index) {
    requested = index;
    if (sliding || index === current) return;
    const incoming = slides[index];
    const image = incoming.querySelector('img');
    if (!image.complete || !image.naturalWidth) return;

    const previous = current;
    const outgoing = slides[previous];
    const distance = (index - previous + slides.length) % slides.length;
    const direction = distance <= slides.length / 2 ? 1 : -1;
    current = index;
    indicators[previous].removeAttribute('aria-current');
    indicators[current].setAttribute('aria-current', 'true');
    outgoing.classList.remove('is-current');
    incoming.classList.add('is-current');
    if (reducedMotion.matches) return;

    sliding = true;
    outgoing.classList.add('is-previous');
    const timing = { duration: 650, easing: 'cubic-bezier(.4, 0, .2, 1)' };
    const enter = incoming.animate([
      { transform: 'translateX(' + (direction * 100) + '%)' },
      { transform: 'translateX(0)' }
    ], timing);
    const leave = outgoing.animate([
      { transform: 'translateX(0)' },
      { transform: 'translateX(' + (-direction * 100) + '%)' }
    ], timing);
    Promise.all([enter.finished, leave.finished]).then(() => {
      outgoing.classList.remove('is-previous');
      sliding = false;
      show(requested);
    });
  }

  function advance() {
    for (let step = 1; step < slides.length; step++) {
      const next = (current + step) % slides.length;
      const image = slides[next].querySelector('img');
      if (image.complete && image.naturalWidth) {
        show(next);
        break;
      }
    }
  }

  function updatePlayback() {
    window.clearInterval(timer);
    playback.hidden = reducedMotion.matches;
    if (!paused && !document.hidden && !reducedMotion.matches) {
      timer = window.setInterval(advance, 5000);
    }
  }

  function select(index) {
    show(index);
    updatePlayback();
  }

  indicators.forEach((indicator, index) => {
    indicator.addEventListener('click', () => select(index));
    slides[index].querySelector('img').addEventListener('load', () => {
      if (requested === index) show(index);
    });
  });
  picker.hidden = false;

  hero.addEventListener('pointerdown', event => {
    if (event.pointerType === 'touch' && event.isPrimary && !event.target.closest('button')) {
      touchStart = { x: event.clientX, y: event.clientY };
    }
  });
  hero.addEventListener('pointercancel', () => { touchStart = null; });
  hero.addEventListener('pointerup', event => {
    if (!touchStart || event.pointerType !== 'touch' || !event.isPrimary) return;
    const dx = event.clientX - touchStart.x;
    const dy = event.clientY - touchStart.y;
    touchStart = null;
    if (Math.abs(dx) > 45 && Math.abs(dx) > 1.5 * Math.abs(dy)) {
      const step = dx < 0 ? 1 : -1;
      select((requested + step + slides.length) % slides.length);
    }
  });

  playback.addEventListener('click', () => {
    paused = !paused;
    playback.setAttribute('aria-pressed', String(paused));
    updatePlayback();
  });
  document.addEventListener('visibilitychange', updatePlayback);
  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches) {
      slides.forEach(slide => slide.getAnimations().forEach(animation => animation.finish()));
    }
    updatePlayback();
  });
  updatePlayback();
})();
