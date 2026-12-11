/* Every-visit CoreSpin-inspired intro; never traps or blocks native input. */
(() => {
  const root = document.documentElement;
  let showing = false, pending = false, cleanup = null;
  function show() {
    if (showing) return;
    if (document.hidden) { pending = true; return; }
    pending = false; showing = true;
    const overlay = document.createElement('div');
    overlay.className = 'splash';
    overlay.innerHTML = '<div class="splash-center"><div class="core-spin" aria-hidden="true"><span class="core-track"></span><span class="core-orbit core-orbit-outer"></span><span class="core-orbit core-orbit-inner"></span><span class="core-dot"></span></div><p class="splash-status" role="status">Initializing</p></div>';
    root.dataset.splashActive = 'true';
    document.body.prepend(overlay);
    document.dispatchEvent(new Event('portfolio:splash-start'));
    let stopped = false, timer = 0, releaseTimer = 0, keyboardNavigation = false;
    function release() {
      clearTimeout(releaseTimer);
      overlay.remove(); delete root.dataset.splashActive; showing = false; cleanup = null;
      document.dispatchEvent(new Event('portfolio:splash-end'));
    }
    function finish(immediate = false) {
      if (stopped) return;
      stopped = true; clearTimeout(timer);
      window.removeEventListener('pointerdown', onPointer, true);
      window.removeEventListener('wheel', onInput, true);
      window.removeEventListener('keydown', onKey, true);
      document.removeEventListener('focusin', onFocus, true);
      if (immediate) release();
      else { overlay.classList.add('splash-exit'); releaseTimer = setTimeout(release, 300); }
    }
    function onPointer() { finish(true); }
    function onInput() { finish(true); }
    function onKey(e) {
      if (e.key === 'Tab') { keyboardNavigation = true; return; }
      finish(true);
    }
    function onFocus(e) {
      let hashId = location.hash.slice(1);
      try { hashId = decodeURIComponent(hashId); } catch (_) {}
      // Browsers may focus a fragment target on initial navigation; that is
      // not user input and must not cancel the every-visit intro.
      if (!keyboardNavigation && hashId && e.target.id === hashId) return;
      finish(true);
    }
    window.addEventListener('pointerdown', onPointer, true);
    window.addEventListener('wheel', onInput, {capture:true,passive:true});
    window.addEventListener('keydown', onKey, true);
    document.addEventListener('focusin', onFocus, true);
    cleanup = () => { if (stopped) release(); else finish(true); };
    timer = setTimeout(() => finish(), 2000);
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && pending) show(); });
  window.addEventListener('pagehide', () => { pending = false; cleanup?.(); });
  window.addEventListener('pageshow', event => { if (event.persisted) show(); });
  show();
})();
