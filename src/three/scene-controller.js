import * as THREE from 'three';
import { PointerController } from './pointer-controller.js';
import { PerformanceManager } from './performance-manager.js';

export function createScene(stage, onFailure) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false, powerPreference: 'low-power' });
  } catch (_) { return null; }

  let scene, pointer, performance, cleanupPartial;
  try {
  const canvas = renderer.domElement;
  canvas.className = 'hero-three';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.tabIndex = -1;
  stage.prepend(canvas);
  renderer.setClearColor(0x000000, 0);
  scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 30);
  camera.position.set(0, 0, 7.5);
  const assembly = new THREE.Group();
  scene.add(assembly);

  // A small set of aligned architectural planes: a visual metaphor for product layers.
  const baseGeometry = new THREE.BoxGeometry(4.5, 2.65, 0.03);
  const frameGeometry = new THREE.EdgesGeometry(baseGeometry);
  baseGeometry.dispose();
  const cyan = new THREE.LineBasicMaterial({ color: 0x67d6ea, transparent: true, opacity: 0.22 });
  const amber = new THREE.LineBasicMaterial({ color: 0xf2a65a, transparent: true, opacity: 0.19 });
  for (let i = 0; i < 3; i++) {
    const frame = new THREE.LineSegments(frameGeometry, i === 1 ? amber : cyan);
    frame.position.set(i * 0.08 - 0.08, (i - 1) * 0.13, (i - 1) * 0.32);
    assembly.add(frame);
  }
  const barGeometry = new THREE.BoxGeometry(0.52, 0.018, 0.018);
  const barMaterial = new THREE.MeshBasicMaterial({ color: 0x67d6ea, transparent: true, opacity: 0.35 });
  for (const [x, y, z] of [[-2.05, 1.18, 0.35], [2.05, -1.18, -0.35]]) {
    const bar = new THREE.Mesh(barGeometry, barMaterial);
    bar.position.set(x, y, z);
    assembly.add(bar);
  }
  assembly.rotation.set(-0.09, -0.24, 0.025);

  pointer = new PointerController(stage);
  performance = new PerformanceManager(stage, resize);
  let raf = 0, active = false, disposed = false, lastTime = 0, elapsed = 0;
  let scrollDirty = true, scrollProgress = 0, ratio = 0;
  const debug = new URLSearchParams(location.search).has('three-debug');
  const onScroll = () => { scrollDirty = true; };
  window.addEventListener('scroll', onScroll, { passive: true });
  const onContextLost = event => {
    event.preventDefault();
    dispose();
    onFailure();
  };
  canvas.addEventListener('webglcontextlost', onContextLost);
  cleanupPartial = dispose;

  function resize() {
    if (disposed) return;
    const width = stage.clientWidth, height = stage.clientHeight;
    if (!width || !height) return;
    ratio = performance.pixelRatio();
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    scrollDirty = true;
  }
  function frame(now) {
    raf = 0;
    if (!active || disposed) return;
    const delta = lastTime ? Math.min((now - lastTime) / 1000, 0.05) : 0;
    lastTime = now;
    elapsed += delta;
    if (performance.pixelRatio() !== ratio) resize();
    if (scrollDirty) {
      const rect = stage.getBoundingClientRect();
      scrollProgress = Math.max(0, Math.min(1, -rect.top / Math.max(1, rect.height)));
      scrollDirty = false;
    }
    const damping = 1 - Math.exp(-3 * delta);
    const targetY = -0.24 + pointer.x * 0.055 + Math.sin(elapsed * 0.45) * 0.025 + scrollProgress * 0.05;
    const targetX = -0.09 + pointer.y * 0.035;
    assembly.rotation.y += (targetY - assembly.rotation.y) * damping;
    assembly.rotation.x += (targetX - assembly.rotation.x) * damping;
    assembly.position.y += (-scrollProgress * 0.14 - assembly.position.y) * damping;
    try { renderer.render(scene, camera); }
    catch (_) { dispose(); onFailure(); return; }
    if (debug) {
      canvas.dataset.drawCalls = String(renderer.info.render.calls);
      canvas.dataset.triangles = String(renderer.info.render.triangles);
    }
    raf = requestAnimationFrame(frame);
  }
  function setActive(value) {
    if (disposed || active === value) return;
    active = value;
    lastTime = 0;
    if (active) { resize(); raf = requestAnimationFrame(frame); }
    else if (raf) { cancelAnimationFrame(raf); raf = 0; }
    if (debug) canvas.dataset.running = String(active);
  }
  function dispose() {
    if (disposed) return;
    setActive(false);
    disposed = true;
    window.removeEventListener('scroll', onScroll);
    canvas.removeEventListener('webglcontextlost', onContextLost);
    pointer.dispose();
    performance.dispose();
    frameGeometry.dispose(); barGeometry.dispose(); cyan.dispose(); amber.dispose(); barMaterial.dispose();
    renderer.dispose();
    canvas.remove();
  }
  resize();
  return { setActive, dispose };
  } catch (_) {
    if (cleanupPartial) { cleanupPartial(); return null; }
    pointer?.dispose();
    performance?.dispose();
    scene?.traverse(object => {
      object.geometry?.dispose();
      if (Array.isArray(object.material)) object.material.forEach(material => material.dispose());
      else object.material?.dispose();
    });
    renderer.dispose();
    renderer.domElement.remove();
    return null;
  }
}
