/* =========================================================
   Osteria del Sole — scene 3D dei piatti
   Modelli (.glb) del sito precedente:
   - pasta-plate.glb (Grab3D, CC0)
   - tiramisu-real.glb (Vinish, CC BY 4.0)
   - wine-glass.glb (Mint, CC0)
   - wine-bottle.glb (Vinish, CC BY 4.0)
   Si carica solo quando la sezione si avvicina allo schermo.
   Se un modello non arriva, resta il modello fatto con il codice.
   ========================================================= */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const canvas = document.getElementById('scene3d');
if (canvas) { init(); }

function init() {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: dpr < 1.5,
    alpha: true,
    powerPreference: 'high-performance'
  });
  renderer.setPixelRatio(dpr);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  try {
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  } catch (err) { /* luci dirette come riserva */ }

  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 80);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.enablePan = false;
  controls.minDistance = 3.2;
  controls.maxDistance = 10;
  controls.minPolarAngle = 0.5;
  controls.maxPolarAngle = 1.48;
  controls.autoRotateSpeed = 0.9;

  scene.add(new THREE.HemisphereLight(0xfff1d0, 0x1a1208, 1.1));
  const key = new THREE.DirectionalLight(0xffe8bf, 2);
  key.position.set(3.5, 5.5, 4);
  scene.add(key);
  const rim = new THREE.PointLight(0xd4af37, 26, 20);
  rim.position.set(-3.5, 2.8, -3);
  scene.add(rim);
  const fill = new THREE.PointLight(0xf5d76e, 9, 14);
  fill.position.set(2.6, 1.4, 3.4);
  scene.add(fill);

  /* Piano d'appoggio: legno scuro con bordo oro */
  const table = new THREE.Mesh(
    new THREE.CylinderGeometry(3.2, 3.2, 0.14, 64),
    new THREE.MeshStandardMaterial({ color: 0x1a140d, roughness: 0.7, metalness: 0.2 })
  );
  table.position.y = -0.07;
  scene.add(table);
  const rimRing = new THREE.Mesh(
    new THREE.TorusGeometry(3.2, 0.02, 8, 96),
    new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.32, metalness: 0.9 })
  );
  rimRing.rotation.x = Math.PI / 2;
  rimRing.position.y = 0.004;
  scene.add(rimRing);

  const root = new THREE.Group();
  scene.add(root);
  const keys = ['pasta', 'tiramisu', 'vino'];
  const dishes = {};
  keys.forEach((k) => {
    dishes[k] = new THREE.Group();
    dishes[k].visible = false;
    root.add(dishes[k]);
  });

  /* Modelli di riserva fatti con il codice */
  function fallback(kind) {
    const g = new THREE.Group();
    const cream = new THREE.MeshStandardMaterial({ color: 0xf1e8d8, roughness: 0.4 });
    const gold = new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.32, metalness: 0.85 });
    const coffee = new THREE.MeshStandardMaterial({ color: 0x3a2417, roughness: 0.75 });
    const pastaMat = new THREE.MeshStandardMaterial({ color: 0xe0b45a, roughness: 0.55 });
    const sauceMat = new THREE.MeshStandardMaterial({ color: 0x9c2f1c, roughness: 0.5 });
    const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.22, transmission: 0.5 });
    const wineMat = new THREE.MeshStandardMaterial({ color: 0x7a1226, roughness: 0.25, metalness: 0.1 });
    if (kind === 'pasta') {
      const plate = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 0.92, 0.08, 48), cream);
      plate.position.y = 0.04; g.add(plate);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.025, 8, 64), gold);
      ring.rotation.x = Math.PI / 2; ring.position.y = 0.09; g.add(ring);
      const nest = new THREE.Mesh(new THREE.SphereGeometry(0.55, 24, 16), pastaMat);
      nest.scale.set(1.25, 0.42, 1.1); nest.position.y = 0.25; g.add(nest);
      const sauce = new THREE.Mesh(new THREE.SphereGeometry(0.3, 20, 12), sauceMat);
      sauce.scale.set(1.2, 0.24, 1.1); sauce.position.y = 0.43; g.add(sauce);
    } else if (kind === 'tiramisu') {
      const plate = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 0.85, 0.07, 48), cream);
      plate.position.y = 0.035; g.add(plate);
      const mats = [coffee, cream, coffee, cream, coffee];
      mats.forEach((m, i) => {
        const layer = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.13, 0.7), m);
        layer.position.y = 0.14 + i * 0.13; g.add(layer);
      });
    } else {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.03, 32), glassMat);
      base.position.y = 0.015; g.add(base);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.52, 16), glassMat);
      stem.position.y = 0.29; g.add(stem);
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.17, 0.58, 32, 1, true), glassMat);
      bowl.position.y = 0.83; g.add(bowl);
      const wine = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.15, 0.28, 32), wineMat);
      wine.position.y = 0.78; g.add(wine);
      const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.82, 24), new THREE.MeshStandardMaterial({ color: 0x12351c, roughness: 0.2, metalness: 0.1 }));
      bottle.position.set(-1.15, 0.41, -0.25); g.add(bottle);
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 0.42, 16), new THREE.MeshStandardMaterial({ color: 0x12351c, roughness: 0.25 }));
      neck.position.set(-1.15, 1.03, -0.25); g.add(neck);
    }
    return g;
  }
  keys.forEach((k) => { dishes[k].add(fallback(k)); });

  function placeModel(model, group, targetSize, opts) {
    opts = opts || {};
    const holder = new THREE.Group();
    const box = new THREE.Box3().setFromObject(model);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    model.position.sub(center);
    holder.add(model);
    const maxDim = Math.max(size.x, size.y, size.z) || 1;
    const s = targetSize / maxDim;
    holder.scale.setScalar(s);
    holder.position.set(opts.x || 0, (size.y * s) / 2 + (opts.y || 0), opts.z || 0);
    if (opts.rotY) { holder.rotation.y = opts.rotY; }
    group.add(holder);
  }

  const loader = new GLTFLoader();
  function loadDish(kind, files) {
    const built = new THREE.Group();
    let pending = files.length;
    let okAny = false;
    function finish() {
      if (okAny) {
        while (dishes[kind].children.length) { dishes[kind].remove(dishes[kind].children[0]); }
        built.children.slice().forEach((c) => { dishes[kind].add(c); });
      }
      if (kind === 'pasta') { setBadge('3D · Trascina e ruota'); }
    }
    files.forEach((f) => {
      loader.load(
        '/models/' + f.url,
        (gltf) => {
          okAny = true;
          placeModel(gltf.scene, built, f.size, { x: f.x, z: f.z, y: f.y });
          pending -= 1;
          if (pending === 0) { finish(); }
        },
        undefined,
        () => {
          pending -= 1;
          if (pending === 0) { finish(); }
        }
      );
    });
  }
  const badge = canvas.parentElement ? canvas.parentElement.querySelector('.badge-3d') : null;
  function setBadge(text) { if (badge) { badge.textContent = text; } }
  setBadge('3D · Caricamento');
  loadDish('pasta', [{ url: 'pasta-plate.glb', size: 2.55 }]);
  loadDish('tiramisu', [{ url: 'tiramisu-real.glb', size: 1.95 }]);
  loadDish('vino', [
    { url: 'wine-glass.glb', size: 1.35, x: 0.25 },
    { url: 'wine-bottle.glb', size: 1.65, x: -1.05, z: -0.3 }
  ]);

  const btns = Array.prototype.slice.call(document.querySelectorAll('[data-dish]'));
  const cap = document.getElementById('dish-caption');
  const desc = document.getElementById('dish-desc');
  const rotBtn = document.getElementById('scene-rotate');
  const resetBtn = document.getElementById('scene-reset');
  let activeKey = 'pasta';
  let narrow = false;

  function setAuto(on) {
    controls.autoRotate = !!on && !reduce;
    if (rotBtn) { rotBtn.setAttribute('aria-pressed', String(!!on && !reduce)); }
  }
  function resetView() {
    const dist = narrow ? 5.8 : 4.45;
    camera.position.set(0, narrow ? 2.05 : 1.62, dist);
    controls.target.set(0, 0.5, 0);
    controls.update();
  }
  function refresh() {
    keys.forEach((k) => { dishes[k].visible = (k === activeKey); });
    btns.forEach((b) => { b.setAttribute('aria-pressed', String(b.dataset.dish === activeKey)); });
    const current = btns.filter((b) => b.dataset.dish === activeKey)[0];
    if (current) {
      if (cap) { cap.textContent = current.dataset.label || ''; }
      if (desc) { desc.textContent = current.dataset.desc || ''; }
    }
  }
  btns.forEach((b) => {
    b.addEventListener('click', () => {
      if (b.dataset.dish === activeKey) { return; }
      activeKey = b.dataset.dish;
      refresh();
      resetView();
    });
  });
  if (rotBtn) {
    rotBtn.addEventListener('click', () => { setAuto(rotBtn.getAttribute('aria-pressed') !== 'true'); });
  }
  if (resetBtn) {
    resetBtn.addEventListener('click', () => { resetView(); });
  }
  setAuto(!reduce);
  refresh();

  function resize() {
    const w = canvas.clientWidth || (canvas.parentElement ? canvas.parentElement.clientWidth : 0);
    const h = canvas.clientHeight || 380;
    if (!w || !h) { return; }
    narrow = w / h < 1.15;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();
  resetView();
  if ('ResizeObserver' in window) { new ResizeObserver(resize).observe(canvas); }
  window.addEventListener('resize', resize);

  let inView = true;
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((entries) => { inView = entries[0].isIntersecting; }, { rootMargin: '140px 0px' }).observe(canvas);
  }
  function loop() {
    window.requestAnimationFrame(loop);
    if (!inView || document.hidden) { return; }
    controls.update();
    renderer.render(scene, camera);
  }
  loop();
}
