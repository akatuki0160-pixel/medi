(() => {
  const hero = document.querySelector('.hero--home');
  if (!hero) return;

  const slides = Array.from(hero.querySelectorAll('.hero-slide'));
  const button = hero.querySelector('.hero-playback');
  if (!button || slides.length < 2) return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let currentIndex = 0;
  let paused = false;
  let timer;

  function advance() {
    for (let offset = 1; offset < slides.length; offset++) {
      const nextIndex = (currentIndex + offset) % slides.length;
      const next = slides[nextIndex];
      const image = next.querySelector('img');
      if (!image.complete || !image.naturalWidth) continue;

      // Keep the outgoing photo opaque behind the incoming fade.
      hero.querySelector('.is-previous')?.classList.remove('is-previous');
      slides[currentIndex].classList.replace('is-current', 'is-previous');
      next.classList.add('is-current');
      currentIndex = nextIndex;
      break;
    }
  }

  function updatePlayback() {
    window.clearInterval(timer);
    button.hidden = reducedMotion.matches;
    if (!paused && !document.hidden && !reducedMotion.matches) {
      timer = window.setInterval(advance, 5000);
    }
  }

  button.addEventListener('click', () => {
    paused = !paused;
    button.setAttribute('aria-pressed', String(paused));
    updatePlayback();
  });
  document.addEventListener('visibilitychange', updatePlayback);
  reducedMotion.addEventListener('change', updatePlayback);
  updatePlayback();
})();
