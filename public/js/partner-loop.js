(() => {
  const gallery = document.querySelector('.partner-gallery');
  if (!gallery) return;

  const track = gallery.querySelector('.partner-track');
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
  }

  reducedMotion.addEventListener('change', updateMotion);
  updateMotion();
})();
