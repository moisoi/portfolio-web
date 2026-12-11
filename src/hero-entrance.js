/* Enhance the existing hero without hiding content when scripts are unavailable. */
(() => {
  const hero = document.querySelector('.hero');
  const copy = hero?.querySelector('.hero-copy');
  if (!hero || !copy || typeof copy.animate !== 'function') return;

  const items = [
    copy.querySelector('.kicker'),
    copy.querySelector('h1'),
    copy.querySelector('.hero-role'),
    ...copy.querySelectorAll('.cta-row .btn'),
    copy.querySelector('.scroll-cue'),
  ].filter(Boolean);
  let visible = !('IntersectionObserver' in window), started = false;
  let animations = [];
  let observer;
  const cancel = () => { animations.forEach(animation => animation.cancel()); animations = []; };
  function start() {
    if (started || !visible || document.hidden || document.documentElement.hasAttribute('data-splash-active')) return;
    started = true;
    observer?.disconnect();
    document.removeEventListener('portfolio:splash-end', start);
    document.removeEventListener('visibilitychange', start);
    if (copy.contains(document.activeElement)) return;
    animations = items.map((item, index) => {
      const animation = item.animate([
        { opacity: 0, transform: 'translate3d(0, 46px, 0) rotateX(-18deg)' },
        { opacity: 1, transform: 'translate3d(0, 0, 0) rotateX(0deg)' },
      ], { duration: 850, delay: index * 100, easing: 'cubic-bezier(.16, 1, .3, 1)', fill: 'both' });
      animation.onfinish = () => animation.cancel();
      return animation;
    });
  }
  copy.addEventListener('focusin', cancel);
  document.addEventListener('portfolio:splash-end', start);
  document.addEventListener('visibilitychange', start);
  if ('IntersectionObserver' in window) {
    observer = new IntersectionObserver(entries => { visible = entries[0].isIntersecting; start(); }, { threshold: .1 });
    observer.observe(hero);
  }
  start();
})();
