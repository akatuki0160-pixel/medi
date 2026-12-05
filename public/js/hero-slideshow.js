(() => {
  const hero = document.querySelector('.hero--home');
  if (!hero) return;

  const slides = Array.from(hero.querySelectorAll('.hero-slide'));
  if (slides.length < 2) return;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let current = 0;
  let requested = 0;
  let sliding = false;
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
    outgoing.classList.remove('is-current');
    incoming.classList.add('is-current');
    if (reducedMotion.matches) return;

    sliding = true;
    outgoing.classList.add('is-previous');
    const timing = { duration: 1100, easing: 'cubic-bezier(.4, 0, .2, 1)' };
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
    if (!document.hidden && !reducedMotion.matches) {
      timer = window.setInterval(advance, 6500);
    }
  }

  slides.forEach((slide, index) => {
    slide.querySelector('img').addEventListener('load', () => {
      if (requested === index) show(index);
    });
  });

  hero.addEventListener('pointerdown', event => {
    if (event.pointerType === 'touch' && event.isPrimary) {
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
      show((requested + step + slides.length) % slides.length);
      updatePlayback();
    }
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
