const mark = document.querySelector('.logo-mark');
if (mark && document.documentElement.dataset.three !== 'off') {
  let controller = null, electric = null, loading = false, failed = false, visible = true, suspended = false, generation = 0;
  const root = document.documentElement;

  function sync() {
    const active = visible && !suspended && !document.hidden && !root.hasAttribute('data-splash-active');
    if (controller) controller.setActive(active);
    if (!active || controller || loading || failed) return;
    loading = true;
    const run = ++generation;
    import('./nav-logo.bundle.js').then(({ createNavLogo }) => {
      if (run !== generation || suspended) return;
      controller = createNavLogo(mark, () => {
        controller = null;
        electric?.dispose(); electric = null;
        failed = true;
        mark.classList.remove('logo-ready');
      }, () => {
        const electricRun = generation;
        import('./electric-logo.bundle.js').then(({ createElectricLogo }) => {
          if (electricRun !== generation || suspended || !controller || !mark.classList.contains('logo-ready')) return;
          electric = createElectricLogo(mark);
        }).catch(() => {}); // The 3D mark remains usable if the optional layer fails.
      });
      controller?.setActive(visible && !suspended && !document.hidden && !root.hasAttribute('data-splash-active'));
    }).catch(() => { if (run === generation) failed = true; }).finally(() => {
      if (run === generation) { loading = false; if (!controller && !failed) sync(); }
    });
  }

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => { visible = entries[0].isIntersecting; sync(); });
    observer.observe(mark);
  }
  document.addEventListener('visibilitychange', sync);
  document.addEventListener('portfolio:splash-end', sync);
  window.addEventListener('pagehide', () => {
    suspended = true; generation++; loading = false;
    electric?.dispose(); electric = null;
    controller?.dispose(); controller = null;
  });
  window.addEventListener('pageshow', () => { suspended = false; sync(); });
  sync();
}
