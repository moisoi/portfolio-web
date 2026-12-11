import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const logoURL = new URL('./obsidian_monolith_M.glb', import.meta.url).href;
const ease = t => 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 3);

export function createSplash(host, callbacks) {
  let renderer, scene, camera, model, key;
  let frameId = 0, disposed = false, paused = false, last = 0, elapsed = 0;
  let loaded = false, sizingRatio = 0, frames = 0, loadPending = false;
  const debug = new URLSearchParams(location.search).has('three-debug');
  const abort = new AbortController();
  const manager = new THREE.LoadingManager();
  const onContextLost = event => { event.preventDefault(); callbacks.fail(); };
  function finishLoad(error = false) {
    if (!loadPending) return;
    loadPending = false;
    if (error) manager.itemError(logoURL);
    manager.itemEnd(logoURL);
  }

  function disposeModel(object) {
    const geometries = new Set(), materials = new Set(), textures = new Set();
    object.traverse(node => {
      if (node.geometry) geometries.add(node.geometry);
      for (const material of (Array.isArray(node.material) ? node.material : [node.material])) {
        if (!material) continue;
        materials.add(material);
        for (const value of Object.values(material)) if (value?.isTexture) textures.add(value);
      }
    });
    geometries.forEach(g => g.dispose()); textures.forEach(t => t.dispose()); materials.forEach(m => m.dispose());
  }
  function resize() {
    if (!renderer || !camera || disposed) return;
    const width = host.clientWidth, height = host.clientHeight;
    if (!width || !height) return;
    sizingRatio = Math.min(window.devicePixelRatio || 1, width < 700 ? 1 : 1.25);
    renderer.setPixelRatio(sizingRatio);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    if (model) frameCamera();
  }
  function frameCamera() {
    const box = new THREE.Box3().setFromObject(model);
    const size = box.getSize(new THREE.Vector3());
    const target = box.getCenter(new THREE.Vector3());
    const vertical = size.y / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
    const horizontal = size.x / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect);
    camera.userData.distance = Math.max(vertical, horizontal) * 1.38 + size.z / 2;
    camera.userData.target = target;
  }
  function tick(now) {
    frameId = 0;
    if (disposed || paused || document.hidden || !loaded) return;
    const delta = last ? (now - last) / 1000 : 0;
    last = now; elapsed += delta;
    const t = Math.min(1, elapsed / 2.4);
    const arrival = ease(Math.max(0, (elapsed - .15) / 1.65));
    const ignition = ease(Math.max(0, (elapsed - .35) / 1.15));
    model.rotation.y = -.18 * (1 - arrival);
    model.rotation.x = .035 * (1 - arrival);
    key.intensity = 1.5 + 10.5 * ignition;
    const target = camera.userData.target;
    camera.position.set(target.x, target.y, target.z + camera.userData.distance * (1.12 - 0.12 * arrival));
    camera.lookAt(target);
    if (sizingRatio !== Math.min(window.devicePixelRatio || 1, host.clientWidth < 700 ? 1 : 1.25)) resize();
    try { renderer.render(scene, camera); } catch (_) { callbacks.fail(); return; }
    if (debug) {
      host.dataset.frames = String(++frames);
      host.dataset.geometries = String(renderer.info.memory.geometries);
      host.dataset.textures = String(renderer.info.memory.textures);
      host.dataset.drawCalls = String(renderer.info.render.calls);
      host.dataset.triangles = String(renderer.info.render.triangles);
    }
    if (t >= 1) { callbacks.complete(); return; }
    frameId = requestAnimationFrame(tick);
  }
  function visibility() {
    if (document.hidden) { if (frameId) cancelAnimationFrame(frameId); frameId = 0; last = 0; }
    else if (loaded && !disposed && !paused && !frameId) frameId = requestAnimationFrame(tick);
  }
  function pause() { paused = true; if (frameId) cancelAnimationFrame(frameId); frameId = 0; }
  function dispose() {
    if (disposed) return;
    disposed = true;
    abort.abort();
    pause();
    window.removeEventListener('resize', resize);
    document.removeEventListener('visibilitychange', visibility);
    if (renderer) {
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.dispose();
      renderer.domElement.remove();
    }
    if (model) disposeModel(model);
  }

  try {
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false, powerPreference: 'low-power' });
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.setAttribute('aria-hidden', 'true');
    renderer.domElement.className = 'splash-canvas';
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    host.appendChild(renderer.domElement);
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(35, 1, .01, 100);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x3d5364, 2));
    key = new THREE.DirectionalLight(0xffffff, 1.5);
    key.position.set(-3, 5, 6); scene.add(key);
    const rim = new THREE.DirectionalLight(0x67d6ea, 3);
    rim.position.set(4, 2, -3); scene.add(rim);
    window.addEventListener('resize', resize, { passive: true });
    document.addEventListener('visibilitychange', visibility);
    resize();
    loadPending = true; manager.itemStart(logoURL);
    fetch(logoURL, { signal: abort.signal }).then(response => {
      if (!response.ok) throw new Error('Logo asset unavailable');
      return response.arrayBuffer();
    }).then(bytes => new GLTFLoader(manager).parseAsync(bytes, new URL('.', logoURL).href))
      .then(async gltf => {
        finishLoad();
        if (disposed) { disposeModel(gltf.scene); return; }
        model = gltf.scene;
        scene.add(model); frameCamera();
        const target = camera.userData.target;
        camera.position.set(target.x, target.y, target.z + camera.userData.distance * 1.12);
        camera.lookAt(target);
        await renderer.compileAsync(scene, camera);
        if (disposed) return;
        renderer.render(scene, camera);
        loaded = true; callbacks.ready(); visibility();
      }).catch(() => { finishLoad(true); if (!disposed) callbacks.fail(); });
  } catch (_) {
    dispose();
    queueMicrotask(() => callbacks.fail());
  }
  return { pause, dispose };
}
