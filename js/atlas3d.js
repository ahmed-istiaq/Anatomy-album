// 3D body viewer. Models: open-anatomy-3d (CC BY 4.0), see models/ATTRIBUTION.md.
import * as THREE from 'three';
import { GLTFLoader } from '../vendor/three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from '../vendor/three/addons/controls/OrbitControls.js';
import { MeshoptDecoder } from '../vendor/three/addons/libs/meshopt_decoder.module.js';

const SHOWN = ['skeleton', 'muscles', 'organs', 'vessels', 'nerves'];

export async function createViewer() {
  const catalog = await fetch('models/catalog.json').then(r => { if (!r.ok) throw new Error('catalog'); return r.json(); });
  const info = Object.fromEntries(catalog.map(s => [s.key, s]));
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  const canvas = renderer.domElement;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, 1, 0.05, 30);
  scene.add(new THREE.HemisphereLight('#eaf6f7', '#1b2b38', 1.7));
  const key = new THREE.DirectionalLight('#ffffff', 1.6);
  key.position.set(1.5, 2, 2);
  camera.add(key);
  scene.add(camera);

  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = true;
  controls.screenSpacePanning = true;
  controls.enableZoom = false; // enabled only while fingers are on the canvas, so the mouse wheel still scrolls the page
  controls.minDistance = 0.6;
  controls.maxDistance = 8;
  controls.minPolarAngle = Math.PI * 0.2;
  controls.maxPolarAngle = Math.PI * 0.7;
  controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
  // Phones: the body fills the width, so by default the page scrolls normally when you touch it.
  // The "Rotate model" button switches the body to grab mode: one finger rotates, two fingers pinch-zoom.
  // Larger screens are always in grab mode.
  const phone = window.matchMedia('(max-width: 640px)');
  let grab = false;
  const applyGrab = () => {
    const on = !phone.matches || grab;
    controls.enabled = on;
    canvas.style.touchAction = on ? 'none' : 'pan-x pan-y';
  };
  applyGrab();
  if (phone.addEventListener) phone.addEventListener('change', applyGrab);
  canvas.setAttribute('aria-label', '3D body. Drag to rotate, click a structure to see its videos.');

  let queued = false;
  const draw = () => { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; renderer.render(scene, camera); }); };
  controls.addEventListener('change', draw);

  // Faint shell that gets denser at the edges, so the inside stays visible.
  const skin = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { color: { value: new THREE.Color('#2bb8d0') } },
    vertexShader: 'varying vec3 n; varying vec3 v; void main(){ vec4 p = modelViewMatrix * vec4(position,1.0); n = normalize(normalMatrix*normal); v = normalize(-p.xyz); gl_Position = projectionMatrix*p; }',
    fragmentShader: 'uniform vec3 color; varying vec3 n; varying vec3 v; void main(){ float rim = pow(1.0 - abs(dot(normalize(n), normalize(v))), 2.0); gl_FragColor = vec4(color, 0.04 + 0.55*rim); }'
  });

  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const cache = {};
  let body = null, layers = new Set(['skeleton', 'organs', 'vessels']), lit = { hover: '', selected: '' };

  function prepare(root) {
    const parts = {}, groups = {};
    root.traverse(o => {
      if (o.parent === root) groups[o.name] = o;
      if (!o.isMesh) return;
      let owner = o;
      while (owner && !info[owner.name]) owner = owner.parent;
      if (!owner) return;
      const s = info[owner.name];
      if (s.system === 'skin') { o.material = skin; o.renderOrder = 10; return; }
      const opacity = s.system === 'skeleton' ? 0.75 : 1;
      o.material = new THREE.MeshStandardMaterial({ color: s.color, roughness: s.system === 'skeleton' ? 0.75 : 0.5, transparent: opacity < 1, opacity, depthWrite: opacity === 1 });
      o.userData.key = s.key;
      (parts[s.key] ||= []).push(o);
    });
    return { root, parts, groups };
  }

  function paint() {
    if (!body) return;
    for (const [k, meshes] of Object.entries(body.parts)) {
      const on = k === lit.selected ? 0.9 : k === lit.hover ? 0.55 : 0;
      for (const m of meshes) { m.material.emissive.set('#ffd166'); m.material.emissiveIntensity = on; }
    }
    draw();
  }
  function applyLayers() {
    if (!body) return;
    for (const name of SHOWN) if (body.groups[name]) body.groups[name].visible = layers.has(name);
    draw();
  }

  function home() {
    const box = new THREE.Box3().setFromObject(body.root);
    const size = box.getSize(new THREE.Vector3()), centre = box.getCenter(new THREE.Vector3());
    const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const distance = Math.max(size.y / 2 / half, size.x / 2 / (half * camera.aspect)) * (window.matchMedia("(max-width: 640px)").matches ? 1.3 : 1.08);
    controls.target.copy(centre);
    camera.position.set(centre.x, centre.y, centre.z + distance);
    controls.update();
    draw();
  }

  let wanted;
  async function setSex(sex, onProgress) {
    wanted = sex;
    cache[sex] ||= loader.loadAsync(`models/anatomy-${sex}.glb`, e => onProgress?.(e.total ? Math.round(e.loaded / e.total * 100) : null))
      .then(g => prepare(g.scene)).catch(e => { delete cache[sex]; throw e; });
    const next = await cache[sex];
    if (wanted !== sex) return;
    if (body) scene.remove(body.root);
    body = next;
    scene.add(body.root);
    applyLayers(); paint(); home();
  }

  // Raycasting a million triangles is slow, so only visible layers are tested.
  const ray = new THREE.Raycaster();
  function pick(event) {
    if (!body) return null;
    const r = canvas.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2((event.clientX - r.left) / r.width * 2 - 1, -(event.clientY - r.top) / r.height * 2 + 1), camera);
    const meshes = Object.values(body.parts).flat().filter(m => layers.has(info[m.userData.key].system));
    const hits = ray.intersectObjects(meshes, false);
    // An organ behind the ribs is what someone pointing at the chest means.
    const hit = hits.find(h => info[h.object.userData.key].system === 'organs') || hits[0];
    return hit ? { key: hit.object.userData.key, height: hit.point.y } : null;
  }

  let onHover = () => {}, onSelect = () => {}, down = null, wait;
  canvas.addEventListener('pointerdown', e => { controls.enableZoom = e.pointerType !== 'mouse'; down = [e.clientX, e.clientY]; clearTimeout(wait); });
  canvas.addEventListener('pointerup', e => {
    if (controls.enabled && down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 6) onSelect(pick(e));
    down = null;
  });
  canvas.addEventListener('pointercancel', () => { down = null; });
  canvas.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || down) return;
    clearTimeout(wait);
    wait = setTimeout(() => onHover(pick(e)), 90);
  });
  canvas.addEventListener('pointerleave', () => { clearTimeout(wait); onHover(null); });

  let observer;

  // Idle spin: the body turns slowly until the user touches or uses it, then it stays put.
  // It only runs while the model is on screen, the tab is visible and the Detailed model is not covering it.
  let idle = !window.matchMedia('(prefers-reduced-motion: reduce)').matches, ticking = false, onScreen = false, io;
  controls.autoRotateSpeed = 1.4;
  const stopIdle = () => { idle = false; controls.autoRotate = false; io?.disconnect(); };
  const tick = () => {
    if (!idle || !onScreen) { ticking = false; return; }
    if (!document.hidden && !canvas.closest('.stage')?.classList.contains('detail-on')) controls.update();
    requestAnimationFrame(tick);
  };
  const wake = () => { if (idle && onScreen && !ticking) { ticking = true; controls.autoRotate = true; requestAnimationFrame(tick); } };
  controls.addEventListener('start', stopIdle);

  return {
    info,
    setGrab(on) { grab = !!on; applyGrab(); },
    attach(host, handlers) {
      ({ onHover, onSelect } = handlers);
      host.append(canvas);
      observer?.disconnect();
      observer = new ResizeObserver(() => {
        const { width, height } = host.getBoundingClientRect();
        if (!width || !height) return;
        renderer.setSize(width, height, false);
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        body ? home() : draw();
      });
      observer.observe(host);
      io?.disconnect();
      if (idle && 'IntersectionObserver' in window) { io = new IntersectionObserver(es => { onScreen = es[0].isIntersecting; wake(); }); io.observe(host); }
    },
    setSex,
    setLayers(next) { layers = new Set(next); applyLayers(); },
    highlight(next) { Object.assign(lit, next); paint(); },
    rotate(angle) {
      stopIdle();
      const offset = camera.position.clone().sub(controls.target).applyAxisAngle(new THREE.Vector3(0, 1, 0), angle);
      camera.position.copy(controls.target).add(offset); controls.update(); draw();
    },
    zoom(factor) {
      stopIdle();
      const offset = camera.position.clone().sub(controls.target).multiplyScalar(factor);
      offset.setLength(THREE.MathUtils.clamp(offset.length(), 0.6, 8));
      camera.position.copy(controls.target).add(offset); controls.update(); draw();
    },
    reset: () => { stopIdle(); if (body) home(); }
  };
}
