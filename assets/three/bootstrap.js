// The existing HTML scene is always the fallback. Set data-three="off" on <html> to disable.
const stage = document.querySelector('#heroStage');
if (stage && document.documentElement.dataset.three !== 'off') {
  let scene = null;
  let near = false;
  let pending = false;
  let failed = false;
  let idleId = null;
  let probePending = false;
  let capability = 'unknown';
  let suspended = false;
  let observed = !('IntersectionObserver' in window);
  // Let an initial deep-link scroll settle before deciding whether the hero is near.
  let initialFragmentScroll = Boolean(location.hash && !['#top', '#top-content'].includes(location.hash));
  if (initialFragmentScroll) setTimeout(() => { initialFragmentScroll = false; sync(); }, 1800);

  function useFallback() {
    capability = 'unavailable';
    failed = true;
    if (!document.documentElement.classList.contains('webgl-unavailable')) {
      document.documentElement.classList.add('webgl-unavailable');
      document.dispatchEvent(new Event('portfolio:webgl-unavailable'));
    }
  }

  function probe() {
    probePending = false;
    if (suspended || document.hidden || capability !== 'unknown' || pending) return;
    try {
      const canvas = document.createElement('canvas');
      const context = canvas.getContext('webgl2', { powerPreference: 'low-power' });
      if (!context || context.isContextLost()) { useFallback(); return; }
      context.getExtension('WEBGL_lose_context')?.loseContext();
      capability = 'available';
    } catch (_) { useFallback(); }
    sync();
  }

  function sync() {
    const active = near && !suspended && !document.hidden && !document.documentElement.hasAttribute('data-splash-active') && stage.dataset.view === 'experience';
    if (scene) scene.setActive(active);
    if (!observed || suspended || document.hidden || document.documentElement.hasAttribute('data-splash-active')) return;
    // Use the renderer itself as the capability test when the hero needs it;
    // only probe separately when the hero won't otherwise create a context.
    if (capability === 'unknown' && !probePending && !pending && (!active || failed || initialFragmentScroll)) {
      probePending = true;
      if ('requestIdleCallback' in window) requestIdleCallback(probe, { timeout: 1800 });
      else setTimeout(probe, 200);
    }
    if (!active || scene || pending || failed || initialFragmentScroll || probePending) return;
    pending = true;
    const load = async () => {
      idleId = null;
      if (!near || suspended || document.hidden || stage.dataset.view !== 'experience') { pending = false; sync(); return; }
      try {
        const { createScene } = await import('./scene.bundle.js');
        if (near && !suspended && !document.hidden && stage.dataset.view === 'experience') {
          scene = createScene(stage, () => { scene = null; useFallback(); });
          if (scene) capability = 'available';
          else useFallback();
        }
      } catch (error) {
        failed = true;
        console.warn('Optional 3D scene unavailable; using the existing hero.', error);
      } finally {
        pending = false;
      }
      if (scene) scene.setActive(near && !suspended && !document.hidden && stage.dataset.view === 'experience');
      else sync();
    };
    if ('requestIdleCallback' in window) idleId = requestIdleCallback(load, { timeout: 1800 });
    else idleId = setTimeout(load, 200);
  }

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      observed = true;
      near = entries[0].isIntersecting;
      sync();
    }, { rootMargin: '200px' });
    observer.observe(stage);
  }
  const viewObserver = new MutationObserver(sync);
  viewObserver.observe(stage, { attributes: true, attributeFilter: ['data-view'] });
  document.addEventListener('visibilitychange', sync);
  document.addEventListener('portfolio:splash-end', sync);
  window.addEventListener('pagehide', () => {
    suspended = true;
    if (idleId !== null) {
      if ('cancelIdleCallback' in window) cancelIdleCallback(idleId);
      else clearTimeout(idleId);
      idleId = null;
      pending = false;
    }
    if (scene) { scene.dispose(); scene = null; }
  });
  window.addEventListener('pageshow', () => { suspended = false; sync(); });
  sync();
}
