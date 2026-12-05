(() => {
  const gallery = document.querySelector('.partner-gallery');
  if (!gallery) return;

  const track = gallery.querySelector('.partner-track');
  const toggle = gallery.querySelector('.partner-playback');
  const repeat = track.firstElementChild.cloneNode(true);
  repeat.setAttribute('aria-hidden', 'true');

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  function updateMotion() {
    if (reducedMotion.matches) {
      repeat.remove();
    } else {
      track.append(repeat);
    }
    track.classList.toggle('is-looping', !reducedMotion.matches);
    toggle.hidden = reducedMotion.matches;
  }

  toggle.addEventListener('click', () => {
    const paused = track.classList.toggle('is-paused');
    toggle.setAttribute('aria-pressed', String(paused));
  });
  reducedMotion.addEventListener('change', updateMotion);
  updateMotion();
})();
