// Keep the existing HTML scene intact if the optional React/Motion island fails.
(() => {
  const card = document.querySelector('.hero-tilt-container');
  if (!card) return;
  let near = !('IntersectionObserver' in window), started = false;
  function sync() {
    if (started || !near || document.hidden || document.documentElement.hasAttribute('data-splash-active')) return;
    started = true;
    import('../../assets/cards/cards.js').catch(() => {});
  }
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => { near = entries[0].isIntersecting; sync(); }, {rootMargin:'150px'});
    observer.observe(card);
  }
  document.addEventListener('visibilitychange', sync);
  document.addEventListener('portfolio:splash-end', sync);
  sync();
})();
