/* One critically damped-style spring per statistic, started on actual entry. */
(() => {
  if (!('IntersectionObserver' in window)) return; // Static final values are the fallback.
  const counters = Array.from(document.querySelectorAll('[data-stat-count]'));
  const states = new Map(counters.map(node => [node.closest('.gauge'), {
    node, target: Number(node.dataset.statCount), visible: false,
    started: false, done: false, position: 0, velocity: 0,
  }]));
  if (!states.size) return;

  let raf = 0, last = 0, suspended = false;
  const canRun = () => !document.hidden && !suspended && !document.documentElement.hasAttribute('data-splash-active');
  function frame(time) {
    raf = 0;
    if (!canRun()) { last = 0; return; }
    const dt = last ? Math.min((time - last) / 1000, .05) : 0;
    last = time;
    let active = false;
    for (const [card, state] of states) {
      if (!state.visible || state.done) continue;
      active = true;
      if (!state.started) { state.started = true; state.node.textContent = '0'; }
      // Unit-mass damped spring: F = -kx - cv. Semi-implicit Euler is
      // bounded by the small timestep above, even on slow frames.
      state.velocity += (70 * (1 - state.position) - 18 * state.velocity) * dt;
      state.position += state.velocity * dt;
      if (Math.abs(1 - state.position) < .001 && Math.abs(state.velocity) < .005) {
        state.position = 1; state.velocity = 0; state.done = true;
        state.node.textContent = String(state.target);
        observer.unobserve(card);
      } else {
        state.node.textContent = String(Math.floor(Math.max(0, Math.min(1, state.position)) * state.target));
      }
    }
    if (active && [...states.values()].some(state => state.visible && !state.done)) raf = requestAnimationFrame(frame);
    else last = 0;
  }
  function sync() {
    if (!canRun() || ![...states.values()].some(state => state.visible && !state.done)) {
      if (raf) cancelAnimationFrame(raf);
      raf = 0; last = 0; return;
    }
    if (!raf) { last = 0; raf = requestAnimationFrame(frame); }
  }
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const state = states.get(entry.target);
      if (state) state.visible = entry.isIntersecting && entry.intersectionRatio >= .25;
    }
    sync();
  }, { threshold: [.25] });
  states.forEach((_, card) => observer.observe(card));
  document.addEventListener('visibilitychange', sync);
  document.addEventListener('portfolio:splash-start', sync);
  document.addEventListener('portfolio:splash-end', sync);
  window.addEventListener('pagehide', () => { suspended = true; sync(); });
  window.addEventListener('pageshow', () => { suspended = false; sync(); });
})();
