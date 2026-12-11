import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

// Navigation-only interpretation of the supplied GLB's M outline. The source
// asset remains untouched; the bevel and orbit are purpose-built for 50px.
const M_OUTLINE = [
  [-2, 1.55], [-1.22, 1.55], [0, .38], [1.2, 1.62], [2, 1.62],
  [2, -1.58], [1.23, -1.58], [1.23, .35], [.22, -.72],
  [-.22, -.72], [-1.23, .35], [-1.23, -1.58], [-2, -1.58],
];
const TAU = Math.PI * 2;

function shapeFrom(points) {
  const shape = new THREE.Shape();
  shape.moveTo(...points[0]);
  points.slice(1).forEach(point => shape.lineTo(...point));
  shape.closePath();
  return shape;
}

function createEmblem() {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  // The original outline remains recognizable, but the body has a deep,
  // machined perimeter and independently beveled, raised titanium insets.
  const face = new THREE.MeshStandardMaterial({ color: 0x202b36, metalness: .76, roughness: .43 });
  const bevel = new THREE.MeshStandardMaterial({ color: 0x445663, metalness: .8, roughness: .37 });
  const geometry = new THREE.ExtrudeGeometry(shapeFrom(M_OUTLINE), {
    depth: 1.02, steps: 1, bevelEnabled: true, bevelThickness: .12,
    bevelSize: .09, bevelSegments: 3, curveSegments: 1,
  });
  geometry.translate(0, 0, -.51);
  body.add(new THREE.Mesh(geometry, [face, bevel]));

  const planes = [
    [[-1.9,1.44],[-1.3,1.44],[-.12,.32],[-.24,-.49],[-1.32,.51],[-1.32,-1.48],[-1.9,-1.48]],
    [[1.28,1.51],[1.9,1.51],[1.9,-1.48],[1.32,-1.48],[1.32,.51],[.26,-.49],[.12,.32]],
  ];
  const insetFace = new THREE.MeshStandardMaterial({ color: 0x2a3541, metalness: .78, roughness: .38 });
  const insetEdge = new THREE.MeshStandardMaterial({ color: 0x3f5260, metalness: .8, roughness: .36 });
  planes.forEach(points => {
    const inset = new THREE.ExtrudeGeometry(shapeFrom(points), {
      depth: .13, bevelEnabled: true, bevelThickness: .025, bevelSize: .025, bevelSegments: 2, steps: 1,
    });
    inset.translate(0, 0, .515);
    body.add(new THREE.Mesh(inset, [insetFace, insetEdge]));
  });

  // Real sloped triangular planes (not flat texture overlays) catch the key
  // and environment at different angles as the monolith slowly turns.
  const facetPositions = [
    -1.82, 1.34,.69, -1.38, 1.34,.69, -1.47,.55,.76,
    -1.82, 1.34,.69, -1.47,.55,.76, -1.82,-1.38,.69,
    -1.82,-1.38,.69, -1.47,.55,.76, -1.39,-1.38,.69,
    -1.30, 1.29,.69, -.21,.29,.70, -.32,-.31,.74,
    -1.30, 1.29,.69, -.32,-.31,.74, -1.30,.62,.69,
    1.39, 1.40,.69, 1.82, 1.40,.69, 1.47,.55,.76,
    1.82, 1.40,.69, 1.82,-1.38,.69, 1.47,.55,.76,
    1.82,-1.38,.69, 1.39,-1.38,.69, 1.47,.55,.76,
    .21,.29,.70, 1.30,1.34,.69, .32,-.31,.74,
    1.30,1.34,.69, 1.30,.62,.69, .32,-.31,.74,
  ];
  const facetGeometry = new THREE.BufferGeometry();
  facetGeometry.setAttribute('position', new THREE.Float32BufferAttribute(facetPositions, 3));
  facetGeometry.computeVertexNormals();
  const facets = new THREE.Mesh(facetGeometry, new THREE.MeshStandardMaterial({
    color: 0x344653, metalness: .72, roughness: .42, side: THREE.DoubleSide,
  }));
  body.add(facets);

  // A narrow structural rail passes behind/in front, with a cyan inlay and
  // travelling light rather than a full-strength neon halo.
  const orbit = new THREE.Group();
  root.add(orbit);
  const orbitPoint = (t, target = new THREE.Vector3()) => target.set(2.66 * Math.cos(t), .08 + .74 * Math.sin(t), .15 + 1.04 * Math.sin(t));
  const points = Array.from({ length: 96 }, (_, i) => orbitPoint(TAU * i / 96));
  const path = new THREE.CatmullRomCurve3(points, true, 'centripetal');
  const rail = new THREE.Mesh(new THREE.TubeGeometry(path, 96, .045, 6, true),
    new THREE.MeshStandardMaterial({ color: 0x465966, metalness: .84, roughness: .31 }));
  orbit.add(rail);
  const inlay = new THREE.Mesh(new THREE.TubeGeometry(path, 96, .025, 5, true),
    new THREE.MeshStandardMaterial({ color: 0x397481, metalness: .65, roughness: .3, emissive: 0x195b6b, emissiveIntensity: .8 }));
  inlay.position.z = .048;
  orbit.add(inlay);
  const pulse = new THREE.Mesh(new THREE.SphereGeometry(.048, 8, 6),
    new THREE.MeshStandardMaterial({ color: 0x91ccd1, metalness: .4, roughness: .28, emissive: 0x348897, emissiveIntensity: .8 }));
  orbit.add(pulse);
  const orbitLight = new THREE.PointLight(0x55aebf, .45, 3.5, 2);
  orbit.add(orbitLight);
  return { root, body, orbit, pulse, orbitLight, orbitPoint };
}

function destroyObject(root) {
  const geometries = new Set(), materials = new Set();
  root.traverse(node => {
    if (node.geometry) geometries.add(node.geometry);
    for (const mat of (Array.isArray(node.material) ? node.material : [node.material])) if (mat) materials.add(mat);
  });
  geometries.forEach(item => item.dispose());
  materials.forEach(item => item.dispose());
}

export function createNavLogo(host, onFailure, onReady = () => {}) {
  let renderer, scene, camera, emblem, environment, key, rim, raf = 0;
  let active = false, ready = false, disposed = false, previous = 0, lastPaint = 0, elapsed = 0, pixelRatio = 0, frames = 0;
  let pointerX = 0, pointerY = 0, tiltX = 0, tiltY = 0;
  let hovering = false, focused = false, touchId = null, engagement = 0, impulse = 0, orbitAngle = .6;
  const debug = new URLSearchParams(location.search).has('three-debug');
  const link = host.closest('a') || host;

  function desiredRatio() { return Math.min(window.devicePixelRatio || 1, window.innerWidth < 640 ? 1.5 : 2); }
  function resize() {
    if (disposed || !renderer) return;
    pixelRatio = desiredRatio();
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(62, 62, false);
    if (ready && !active) renderStill();
  }
  function setPose(time, x, y, energy = 0, accent = 0) {
    // Turn the actual metal body and orbit, not a glow or a flat overlay. Keep
    // the M facing forward while making its depth readable at nav scale.
    emblem.root.rotation.set(
      -.1 + y * .27 + Math.sin(time * .65) * (.055 + energy * .025),
      -.22 + x * .34 + Math.sin(time * .52) * (.095 + energy * .035),
      Math.sin(time * .48) * (.025 + energy * .025) + x * .025
    );
    emblem.root.position.y = Math.sin(time * .75) * (.055 + energy * .02);
    emblem.body.rotation.y = x * .085 + Math.sin(time * 1.05) * energy * .04;
    emblem.body.rotation.x = y * .035;
    emblem.orbit.rotation.set(
      Math.sin(time * .8) * (.045 + energy * .10),
      Math.sin(time * .6) * (.07 + energy * .11) + x * .09,
      Math.sin(time * .72) * (.025 + energy * .08) - y * .04
    );
    emblem.orbitPoint(orbitAngle, emblem.pulse.position);
    emblem.pulse.position.z += .052;
    emblem.orbitLight.position.copy(emblem.pulse.position);
    emblem.pulse.material.emissiveIntensity = .7 + .15 * (.5 + .5 * Math.sin(time * .7)) + accent * .15;
    key.position.x = -3 + x * 1.4 + Math.sin(time * .6) * .3;
    rim.position.y = 2 + y * .9;
    // Approximate the perspective of the live mesh for the separate electric trace.
    const layer = host.querySelector('.electric-layer');
    if (layer) layer.style.transform = `perspective(165px) translateY(${-emblem.root.position.y * 8.8}px) rotateZ(${-emblem.root.rotation.z}rad) rotateY(${emblem.root.rotation.y + emblem.body.rotation.y}rad) rotateX(${-emblem.root.rotation.x - emblem.body.rotation.x}rad)`;
  }
  function renderStill() {
    if (disposed || !renderer || !ready) return;
    setPose(0, 0, 0);
    try { renderer.render(scene, camera); } catch (_) { fail(); }
  }
  function frame(now) {
    raf = 0;
    if (disposed || !active || !ready || document.hidden) return;
    if (lastPaint && now - lastPaint < 32) { raf = requestAnimationFrame(frame); return; }
    const delta = previous ? Math.min((now - previous) / 1000, .1) : 0;
    previous = now; lastPaint = now; elapsed += delta;
    const blend = 1 - Math.exp(-delta * 9);
    tiltX += (pointerX - tiltX) * blend; tiltY += (pointerY - tiltY) * blend;
    const targetEnergy = hovering || focused || touchId !== null ? 1 : 0;
    engagement += (targetEnergy - engagement) * (1 - Math.exp(-delta * 5));
    impulse *= Math.exp(-delta * 2.5);
    orbitAngle = (orbitAngle + delta * (.8 + engagement * 1.15 + impulse * .55)) % TAU;
    setPose(elapsed, tiltX, tiltY, engagement, impulse);
    if (pixelRatio !== desiredRatio()) resize();
    try { renderer.render(scene, camera); } catch (_) { fail(); return; }
    if (debug) {
      host.dataset.navFrames = String(++frames);
      host.dataset.navCalls = String(renderer.info.render.calls);
      host.dataset.navTriangles = String(renderer.info.render.triangles);
      host.dataset.navTiltX = tiltX.toFixed(3);
      host.dataset.navTiltY = tiltY.toFixed(3);
      host.dataset.navEnergy = engagement.toFixed(3);
      host.dataset.navRotationX = emblem.root.rotation.x.toFixed(3);
      host.dataset.navRotationY = emblem.root.rotation.y.toFixed(3);
      host.dataset.navOrbitX = emblem.orbit.rotation.x.toFixed(3);
      host.dataset.navOrbitAngle = orbitAngle.toFixed(3);
    }
    raf = requestAnimationFrame(frame);
  }
  function updateLoop() {
    if (debug) host.dataset.navRunning = String(active && ready);
    previous = 0; lastPaint = 0;
    if (!active && raf) { cancelAnimationFrame(raf); raf = 0; }
    if (active && ready && !raf) raf = requestAnimationFrame(frame);
  }
  function setActive(value) {
    if (disposed || active === value) return;
    active = value;
    if (!value) { hovering = false; touchId = null; pointerX = 0; pointerY = 0; }
    updateLoop();
  }
  function setPointer(event) {
    const rect = link.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    pointerX = THREE.MathUtils.clamp((event.clientX - rect.left) / rect.width * 2 - 1, -1, 1);
    pointerY = THREE.MathUtils.clamp((event.clientY - rect.top) / rect.height * 2 - 1, -1, 1);
  }
  function onPointerEnter(event) {
    if (event.pointerType === 'mouse' || event.pointerType === 'pen') { hovering = true; setPointer(event); }
  }
  function onPointerMove(event) {
    if (event.pointerType === 'mouse' || event.pointerType === 'pen') { hovering = true; setPointer(event); }
    else if (event.pointerId === touchId) setPointer(event);
  }
  function onPointerDown(event) {
    impulse = 1;
    if (event.pointerType === 'touch') { touchId = event.pointerId; setPointer(event); }
  }
  function onPointerUp(event) {
    if (event.pointerId === touchId) { touchId = null; pointerX = 0; pointerY = 0; }
  }
  function onPointerLeave(event) {
    if (event.pointerType === 'mouse' || event.pointerType === 'pen') { hovering = false; pointerX = 0; pointerY = 0; }
  }
  function onFocus() { focused = true; impulse = 1; }
  function onBlur() { focused = false; }
  function onKeyDown(event) { if (event.key === 'Enter' || event.key === ' ') impulse = 1; }
  function onContextLost(event) { event.preventDefault(); fail(); }
  function fail() { if (!disposed) { dispose(); onFailure(); } }
  function dispose() {
    if (disposed) return;
    disposed = true;
    if (raf) cancelAnimationFrame(raf);
    window.removeEventListener('resize', resize);
    link.removeEventListener('pointerenter', onPointerEnter);
    link.removeEventListener('pointermove', onPointerMove);
    link.removeEventListener('pointerdown', onPointerDown);
    link.removeEventListener('pointerleave', onPointerLeave);
    window.removeEventListener('pointerup', onPointerUp);
    window.removeEventListener('pointercancel', onPointerUp);
    link.removeEventListener('focus', onFocus);
    link.removeEventListener('blur', onBlur);
    link.removeEventListener('keydown', onKeyDown);
    host.classList.remove('logo-ready');
    if (emblem) destroyObject(emblem.root);
    environment?.dispose();
    if (renderer) {
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.dispose(); renderer.domElement.remove();
    }
  }

  try {
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    renderer.domElement.className = 'nav-logo-canvas';
    renderer.domElement.setAttribute('aria-hidden', 'true');
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    host.appendChild(renderer.domElement);
    scene = new THREE.Scene();
    const studio = new RoomEnvironment();
    const pmrem = new THREE.PMREMGenerator(renderer);
    try { environment = pmrem.fromScene(studio, .04); }
    finally { pmrem.dispose(); studio.dispose(); }
    scene.environment = environment.texture;
    scene.environmentIntensity = .4;
    // The larger transparent canvas gives the wider orbit room without changing
    // the M's on-screen size or the home link's 50px layout footprint.
    const fov = 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(35 / 2)) * 62 / 50) * 180 / Math.PI;
    camera = new THREE.PerspectiveCamera(fov, 1, .01, 100);
    camera.position.set(0, 0, 8.9); camera.lookAt(0, 0, 0);
    scene.add(new THREE.HemisphereLight(0xc3d3e6, 0x1d232e, 1.1));
    key = new THREE.DirectionalLight(0xe0ecf7, 2.35); key.position.set(-3, 5, 6); scene.add(key);
    rim = new THREE.DirectionalLight(0x74bbcb, 1.35); rim.position.set(4, 2, -3); scene.add(rim);
    const violet = new THREE.DirectionalLight(0x8277bd, .75); violet.position.set(-4, -1, -2); scene.add(violet);
    emblem = createEmblem(); scene.add(emblem.root);
    setPose(0, 0, 0);
    resize();
    window.addEventListener('resize', resize, { passive: true });
    link.addEventListener('pointerenter', onPointerEnter, { passive: true });
    link.addEventListener('pointermove', onPointerMove, { passive: true });
    link.addEventListener('pointerdown', onPointerDown, { passive: true });
    link.addEventListener('pointerleave', onPointerLeave);
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    window.addEventListener('pointercancel', onPointerUp, { passive: true });
    link.addEventListener('focus', onFocus);
    link.addEventListener('blur', onBlur);
    link.addEventListener('keydown', onKeyDown);
    focused = document.activeElement === link;
    renderer.compileAsync(scene, camera).then(() => {
      if (disposed) return;
      ready = true; renderStill();
      if (disposed) return;
      host.classList.add('logo-ready'); updateLoop(); onReady();
    }).catch(fail);
  } catch (_) { dispose(); queueMicrotask(onFailure); }
  return { setActive, dispose };
}
