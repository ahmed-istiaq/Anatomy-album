// 3D body viewer. Models: open-anatomy-3d (CC BY 4.0), see models/ATTRIBUTION.md.
import * as THREE from 'three';
import { GLTFLoader } from '../vendor/three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from '../vendor/three/addons/controls/OrbitControls.js';
import { MeshoptDecoder } from '../vendor/three/addons/libs/meshopt_decoder.module.js';

const SHOWN = ['skeleton', 'muscles', 'organs', 'vessels', 'nerves'];

// Detailed model: Human Atlas data (MIT code, BodyParts3D CC BY 4.0), see human-atlas/ATTRIBUTION.md.
const DETAIL_BASE = 'human-atlas/';
const DETAIL_SYSTEMS = [
  ['skeletal', 'Skeleton', '#e2d9ba'], ['muscular', 'Muscles', '#a85b50'], ['cardiac', 'Heart', '#b96760'], ['sensory', 'Sensory organs', '#b0c8ce'],
  ['arterial', 'Arteries', '#c05245'], ['venous', 'Veins', '#527c9f'], ['nervous', 'Nervous system', '#d8b565'], ['respiratory', 'Respiratory', '#b98991'],
  ['digestive', 'Digestive', '#b8916b'], ['urinary', 'Urinary', '#b47961'], ['lymphatic', 'Lymphatic', '#879f7c'], ['endocrine', 'Endocrine', '#c5a09a'],
  ['reproductive', 'Reproductive', '#bda098'], ['integumentary', 'Body surface', '#ba9b7d'], ['connective', 'Connective tissue', '#aec3bb']
];
const DETAIL_DEFAULT = ['skeletal', 'cardiac', 'respiratory', 'digestive', 'arterial', 'venous'];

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
  controls.zoomToCursor = true;
  controls.zoomSpeed = 1.2;
  // Mouse wheel: zooms in full screen; on the page it needs Ctrl (or a trackpad pinch), so plain scrolling still moves the page.
  canvas.addEventListener('wheel', e => { controls.enableZoom = !!(canvas.closest('.stage.full') || e.ctrlKey || e.metaKey); }, { capture: true });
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
  let iso = null, isoSet = null, isoName = '', isoView = null, tween = 0;
  let mode = 'basic', det = null, detPromise = null, dlayers = new Set(DETAIL_DEFAULT);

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
    if (mode === 'detail') { paintDetail(); return; }
    if (!body) return;
    for (const [k, meshes] of Object.entries(body.parts)) {
      const on = k === lit.selected ? (iso ? 0 : 0.9) : k === lit.hover ? 0.55 : 0;
      for (const m of meshes) { m.material.emissive.set('#ffd166'); m.material.emissiveIntensity = on; }
    }
    draw();
  }
  function applyLayers() {
    if (mode === 'detail') { applyDetailLayers(); return; }
    if (!body) return;
    refreshBasic();
  }
  // One place decides what is visible: layers, hidden structures and the isolated structure.
  function refreshBasic() {
    if (!body) return;
    for (const [k, ms] of Object.entries(body.parts)) {
      const vis = !(body.hidden && body.hidden.has(k)) && (!iso || k === iso);
      for (const m of ms) m.visible = vis;
    }
    for (const name of SHOWN) if (body.groups[name]) body.groups[name].visible = iso ? name === info[iso]?.system : layers.has(name);
    draw();
  }

  function home() {
    if (iso && frameIso(false)) return;
    const box = new THREE.Box3().setFromObject(mode === 'detail' && det ? det.root : body.root);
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
    body.root.visible = mode === 'basic';
    iso = null; isoView = null;
    applyLayers(); paint(); home();
  }

  // Raycasting a million triangles is slow, so only visible layers are tested.
  const ray = new THREE.Raycaster();
  function pick(event) {
    if (mode === 'detail') return pickDetail(event);
    if (!body) return null;
    const r = canvas.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2((event.clientX - r.left) / r.width * 2 - 1, -(event.clientY - r.top) / r.height * 2 + 1), camera);
    const meshes = Object.values(body.parts).flat().filter(m => m.visible && (iso ? info[m.userData.key].system === info[iso]?.system : layers.has(info[m.userData.key].system)));
    const hits = ray.intersectObjects(meshes, false);
    // An organ behind the ribs is what someone pointing at the chest means.
    const hit = hits.find(h => info[h.object.userData.key].system === 'organs') || hits[0];
    return hit ? { key: hit.object.userData.key, height: hit.point.y } : null;
  }


  // ---------- Detailed model (drawn inside this same viewer, no iframe) ----------
  // One merged mesh per body system keeps the draw calls low. A part's triangles are found again through `ranges`.
  const EMPTY = new THREE.BufferGeometry();
  const pickScene = new THREE.Scene();
  const pickTarget = new THREE.WebGLRenderTarget(1, 1);
  const pixel = new Uint8Array(4);
  // Hidden parts: one texel per part (red = 255 means hidden). The shaders look it up through the part index attribute.
  const hideUniforms = { hideTex: { value: new THREE.DataTexture(new Uint8Array(4), 1, 1) }, hideW: { value: 1 } };
  hideUniforms.hideTex.value.needsUpdate = true;
  const HIDE_LOOKUP = 'texture2D(hideTex, vec2((partIndex + 0.5) / hideW, 0.5)).r';
  const patchHide = mat => {
    mat.onBeforeCompile = sh => {
      sh.uniforms.hideTex = hideUniforms.hideTex; sh.uniforms.hideW = hideUniforms.hideW;
      sh.vertexShader = 'attribute float partIndex; uniform sampler2D hideTex; uniform float hideW; varying float vHide;\n'
        + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvHide = ' + HIDE_LOOKUP + ';');
      sh.fragmentShader = 'varying float vHide;\n'
        + sh.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (vHide > 0.5) discard;');
    };
    return mat;
  };
  const pickMaterial = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { hideTex: hideUniforms.hideTex, hideW: hideUniforms.hideW },
    vertexShader: 'attribute float partIndex; uniform sampler2D hideTex; uniform float hideW; varying float id; varying float vHide; void main(){ id = partIndex; vHide = ' + HIDE_LOOKUP + '; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying float id; varying float vHide; void main(){ if (vHide > 0.5) discard; float v = floor(id + 0.5); gl_FragColor = vec4(mod(v, 256.0) / 255.0, floor(v / 256.0) / 255.0, 0.0, 1.0); }'
  });
  const overlay = (intensity) => {
    const m = new THREE.Mesh(EMPTY, new THREE.MeshStandardMaterial({ color: '#ffd166', emissive: '#ffd166', emissiveIntensity: intensity, roughness: 0.5, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    m.visible = false; m.frustumCulled = false; m.userData.key = ''; m.renderOrder = 5;
    return m;
  };

  async function fetchBytes(url, signal, onBytes) {
    const res = await fetch(url, { signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    if (!res.body) { const b = new Uint8Array(await res.arrayBuffer()); onBytes(b.length); return b; }
    const reader = res.body.getReader(), pieces = []; let size = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      pieces.push(value); size += value.length; onBytes(value.length);
    }
    const out = new Uint8Array(size); let at = 0;
    for (const p of pieces) { out.set(p, at); at += p.length; }
    return out;
  }

  async function buildDetail({ onProgress = () => {}, onStage = () => {}, signal } = {}) {
    const base = new URL(DETAIL_BASE, document.baseURI).href;
    const res = await fetch(base + 'models/atlas.json', { signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const atlas = await res.json();
    const gz = 'DecompressionStream' in window;                       // older browsers fall back to the plain files
    const total = atlas.chunks.reduce((n, c) => n + ((gz && c.gzipBytes) || c.bytes || 0), 0) || 1;
    let got = 0;
    const byChunk = atlas.chunks.map(() => []);
    atlas.parts.forEach((p, i) => byChunk[p.chunk].push(i));
    const slices = new Array(atlas.parts.length);

    let next = 0;
    const worker = async () => {
      while (next < atlas.chunks.length) {
        const ci = next++, c = atlas.chunks[ci], zipped = gz && !!c.gzip;
        let bytes = await fetchBytes(base + (zipped ? c.gzip : c.url).replace(/^\//, ''), signal, n => { got += n; onProgress(got, total); });
        if (zipped && bytes[0] === 0x1f && bytes[1] === 0x8b) {
          bytes = new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
        }
        const buf = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
        for (const i of byChunk[ci]) {
          const p = atlas.parts[i];
          slices[i] = {
            pos: new Float32Array(buf, p.positions, p.vertexCount * 3).slice(),
            nor: new Int16Array(buf, p.normals, p.vertexCount * 3).slice(),
            idx: new Uint32Array(buf, p.indices, p.indexCount).slice()
          };
        }
      }
    };
    await Promise.all([worker(), worker(), worker()]);
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');

    onStage('Building the 3D body…');
    await new Promise(r => setTimeout(r, 30));
    const known = new Set(DETAIL_SYSTEMS.map(s => s[0]));
    const groups = new Map(DETAIL_SYSTEMS.map(s => [s[0], []]));
    atlas.parts.forEach((p, i) => groups.get(known.has(p.system) ? p.system : 'connective').push(i));
    const root = new THREE.Group(), meshes = new Map(), pickMeshes = new Map(), ranges = new Array(atlas.parts.length), systems = [];
    root.visible = false;
    for (const [id, name, color] of DETAIL_SYSTEMS) {
      const list = groups.get(id);
      if (!list.length) continue;
      let vt = 0, it = 0;
      for (const i of list) { vt += atlas.parts[i].vertexCount; it += atlas.parts[i].indexCount; }
      const pos = new Float32Array(vt * 3), nor = new Int16Array(vt * 3), idx = new Uint32Array(it), pid = new Float32Array(vt);
      let v = 0, k = 0;
      for (const i of list) {
        const s = slices[i], n = atlas.parts[i].vertexCount;
        pos.set(s.pos, v * 3); nor.set(s.nor, v * 3); pid.fill(i, v, v + n);
        for (let j = 0; j < s.idx.length; j++) idx[k + j] = s.idx[j] + v;
        ranges[i] = { v0: v, vn: n, i0: k, n: s.idx.length };
        v += n; k += s.idx.length; slices[i] = null;
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.BufferAttribute(nor, 3, true));
      g.setAttribute('partIndex', new THREE.BufferAttribute(pid, 1));
      g.setIndex(new THREE.BufferAttribute(idx, 1));
      g.computeBoundingSphere(); g.computeBoundingBox();
      for (const i of list) ranges[i].geo = g;
      const skin = id === 'integumentary';
      const mesh = new THREE.Mesh(g, patchHide(new THREE.MeshStandardMaterial({ color, metalness: 0.08, roughness: 0.55, side: THREE.DoubleSide, transparent: skin, opacity: skin ? 0.1 : 1, depthWrite: !skin })));
      if (skin) mesh.renderOrder = 10;
      root.add(mesh); meshes.set(id, mesh);
      if (!skin) { const pm = new THREE.Mesh(g, pickMaterial); pm.frustumCulled = false; pickScene.add(pm); pickMeshes.set(id, pm); }
      systems.push({ id, name, color, count: list.length });
      await new Promise(r => setTimeout(r, 0));
    }
    const hoverMesh = overlay(0.55), selectMesh = overlay(0.95);
    root.add(hoverMesh, selectMesh);
    scene.add(root);
    const hideW = THREE.MathUtils.ceilPowerOfTwo(atlas.parts.length), hideData = new Uint8Array(hideW * 4);
    const hideTex = new THREE.DataTexture(hideData, hideW, 1);
    hideTex.needsUpdate = true;
    hideUniforms.hideTex.value = hideTex; hideUniforms.hideW.value = hideW;
    // Whole organs: a part belongs to the smallest organ concept that contains it (liver, heart, lungs ...).
    const WHOLE = new Set(['liver', 'heart', 'stomach', 'spleen', 'pancreas', 'left kidney', 'right kidney', 'urinary bladder', 'small intestine', 'large intestine', 'right lung', 'left lung', 'brain', 'aorta', 'right eyeball', 'left eyeball', 'thyroid gland', 'gallbladder', 'oesophagus', 'trachea', 'larynx', 'uterus', 'prostate', 'spinal cord', 'thymus', 'tongue']);
    const pid = new Map(atlas.parts.map((p, i) => [p.id, i])), groupOf = new Map();
    (atlas.concepts || []).filter(c => WHOLE.has(c.name.toLowerCase()) && c.elements.length > 1).sort((a, b) => b.elements.length - a.elements.length).forEach(c => {
      const members = c.elements.map(e => pid.get(e)).filter(i => i !== undefined), g = { name: c.name.charAt(0).toUpperCase() + c.name.slice(1), members };
      members.forEach(i => groupOf.set(i, g));
    });
    det = { root, meshes, pickMeshes, ranges, systems, groupOf, parts: atlas.parts, hoverMesh, selectMesh, hidden: new Set(), hideData, hideTex };
    return det;
  }

  function disposeDetail() {
    if (!det) return;
    scene.remove(det.root);
    det.meshes.forEach(m => { m.geometry.dispose(); m.material.dispose(); });
    pickScene.clear();
    for (const o of [det.hoverMesh, det.selectMesh]) { if (o.geometry !== EMPTY) o.geometry.dispose(); o.material.dispose(); }
    iso = null; isoSet = null; isoName = ''; det.hideTex.dispose(); hideUniforms.hideTex.value = new THREE.DataTexture(new Uint8Array(4), 1, 1); hideUniforms.hideTex.value.needsUpdate = true; hideUniforms.hideW.value = 1;
    det = null; detPromise = null; draw();
  }

  function applyDetailLayers() {
    if (!det) return;
    const isoSys = iso != null ? new Set([...isoSet].map(i => det.parts[i].system)) : null;
    det.meshes.forEach((m, id) => { m.visible = iso != null ? isoSys.has(id) : dlayers.has(id); });
    for (let i = 0; i < det.parts.length; i++) det.hideData[i * 4] = det.hidden.has(i) || (iso != null && !isoSet.has(i)) ? 255 : 0;
    det.hideTex.needsUpdate = true;
    paintDetail();
  }

  function partGeometry(i) {
    const r = det.ranges[i], g = r.geo, pa = g.attributes.position.array, na = g.attributes.normal.array, ia = g.index.array;
    const out = new THREE.BufferGeometry(), a = r.v0 * 3, b = (r.v0 + r.vn) * 3, local = new Uint32Array(r.n);
    for (let j = 0; j < r.n; j++) local[j] = ia[r.i0 + j] - r.v0;
    out.setAttribute('position', new THREE.BufferAttribute(pa.subarray(a, b), 3));
    out.setAttribute('normal', new THREE.BufferAttribute(na.subarray(a, b), 3, true));
    out.setIndex(new THREE.BufferAttribute(local, 1));
    return out;
  }

  function paintDetail() {
    if (!det) return;
    for (const [mesh, key] of [[det.hoverMesh, lit.hover], [det.selectMesh, iso != null ? '' : lit.selected]]) {
      const show = key !== '' && key != null && det.parts[+key] && dlayers.has(det.parts[+key].system) && !det.hidden.has(+key);
      const want = show ? String(key) : '';
      if (mesh.userData.key !== want) {
        if (mesh.geometry !== EMPTY) mesh.geometry.dispose();
        mesh.geometry = show ? partGeometry(+key) : EMPTY;
        mesh.userData.key = want;
      }
      mesh.visible = show;
    }
    draw();
  }

  // Picking draws every visible part in its own colour into a 1 pixel target under the pointer, so it stays fast with 2 million triangles.
  function pickDetail(event) {
    if (!det) return null;
    const r = canvas.getBoundingClientRect(), x = event.clientX - r.left, y = event.clientY - r.top;
    if (x < 0 || y < 0 || x >= r.width || y >= r.height) return null;
    const isoSys = iso != null ? new Set([...isoSet].map(i => det.parts[i].system)) : null;
    det.pickMeshes.forEach((m, id) => { m.visible = iso != null ? isoSys.has(id) : dlayers.has(id); });
    camera.updateMatrixWorld();
    camera.setViewOffset(r.width, r.height, Math.floor(x), Math.floor(y), 1, 1);
    renderer.setRenderTarget(pickTarget);
    renderer.clear();
    renderer.render(pickScene, camera);
    renderer.readRenderTargetPixels(pickTarget, 0, 0, 1, 1, pixel);
    renderer.setRenderTarget(null);
    camera.clearViewOffset();
    if (!pixel[3]) return null;
    const i = pixel[0] + pixel[1] * 256, p = det.parts[i];
    return p ? { key: String(i), height: (p.bounds[0][1] + p.bounds[1][1]) / 2 } : null;
  }


  // ---------- Isolate one structure ----------
  function isoBox() {
    if (iso == null) return null;
    if (mode === 'detail' && det) {
      const box = new THREE.Box3();
      isoSet.forEach(i => { const b = det.parts[i].bounds; box.expandByPoint(new THREE.Vector3(...b[0])); box.expandByPoint(new THREE.Vector3(...b[1])); });
      return box;
    }
    if (body && body.parts[iso]) { const box = new THREE.Box3(); body.parts[iso].forEach(m => box.expandByObject(m)); return box; }
    return null;
  }
  function flyTo(target, position, done) {
    cancelAnimationFrame(tween);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { controls.target.copy(target); camera.position.copy(position); controls.update(); draw(); done && done(); return; }
    const t0 = controls.target.clone(), p0 = camera.position.clone(), start = performance.now();
    const step = now => {
      const k = Math.min(1, (now - start) / 550), e = 1 - Math.pow(1 - k, 3);
      controls.target.lerpVectors(t0, target, e); camera.position.lerpVectors(p0, position, e);
      controls.update(); draw();
      if (k < 1) tween = requestAnimationFrame(step); else done && done();
    };
    tween = requestAnimationFrame(step);
  }
  function frameIso(animate) {
    const box = isoBox(); if (!box || box.isEmpty()) return false;
    const size = box.getSize(new THREE.Vector3()), centre = box.getCenter(new THREE.Vector3());
    const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const distance = THREE.MathUtils.clamp(Math.max(size.y / 2 / half, size.x / 2 / (half * camera.aspect), size.z / 2 / half) * 1.7, controls.minDistance, 8);
    const dir = camera.position.clone().sub(controls.target).normalize();
    const position = centre.clone().add(dir.multiplyScalar(distance));
    if (animate) flyTo(centre, position); else { controls.target.copy(centre); camera.position.copy(position); controls.update(); draw(); }
    return true;
  }
  function setIsolate(key, whole) {
    if (key == null || key === '') return clearIsolate();
    if (iso == null) isoView = { target: controls.target.clone(), position: camera.position.clone() };
    iso = String(key);
    isoSet = null; isoName = '';
    if (mode === 'detail' && det) { const g = whole ? det.groupOf.get(+iso) : null; isoSet = new Set(g ? g.members : [+iso]); isoName = g ? g.name : det.parts[+iso].name; }
    controls.minDistance = 0.12;
    stopIdle();
    applyLayers(); paint();
    frameIso(true);
  }
  function clearIsolate(keepView) {
    if (iso == null) return;
    iso = null; isoSet = null; isoName = '';
    controls.minDistance = mode === 'detail' ? 0.25 : 0.6;
    applyLayers(); paint();
    if (isoView && !keepView) flyTo(isoView.target, isoView.position);
    isoView = null;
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
    if (!document.hidden) controls.update();
    requestAnimationFrame(tick);
  };
  const wake = () => { if (idle && onScreen && !ticking) { ticking = true; controls.autoRotate = true; requestAnimationFrame(tick); } };
  controls.addEventListener('start', stopIdle);

  // Browsers (phones above all) can take the GPU context away after a long time in the background or under memory pressure.
  let lost = false, lostHandler = null;
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; lostHandler && lostHandler(); });
  canvas.addEventListener('webglcontextrestored', () => { lost = false; draw(); });

  const api = {
    info,
    isLost: () => lost || renderer.getContext().isContextLost(),
    onLost(fn) { lostHandler = fn; },
    destroy() {
      stopIdle(); observer?.disconnect(); io?.disconnect(); lostHandler = null;
      try { renderer.dispose(); renderer.forceContextLoss(); } catch (e) {}
      canvas.remove();
    },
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
    setLayers(next) { if (mode === 'detail') dlayers = new Set(next); else layers = new Set(next); applyLayers(); },
    getMode: () => mode,
    loadDetail(opts) { return detPromise ||= buildDetail(opts).catch(e => { detPromise = null; throw e; }); },
    disposeDetail() { if (mode === 'detail') api.setMode('basic'); disposeDetail(); },
    detailInfo: () => det && { systems: det.systems, parts: det.parts },
    describe: key => {
      if (mode === 'detail' && det) { const p = det.parts[+key]; return { label: p.name, system: p.system, height: (p.bounds[0][1] + p.bounds[1][1]) / 2 }; }
      return { label: info[key].label, system: info[key].system };
    },
    hide(key) {
      if (mode === 'detail') { if (!det) return; det.hidden.add(+key); applyDetailLayers(); }
      else if (body) { (body.hidden ||= new Set()).add(key); refreshBasic(); }
      lit.hover = ''; lit.selected = ''; paint();
    },
    showAll() {
      if (mode === 'detail') { if (!det) return; det.hidden.clear(); applyDetailLayers(); }
      else if (body?.hidden) { body.hidden.clear(); refreshBasic(); }
      paint();
    },
    isolate(key, whole = true) { setIsolate(key, whole); },
    isolatedName: () => isoName,
    wholeOf: key => (det && mode === 'detail' ? det.groupOf.get(+key)?.name || '' : ''),
    clearIsolate() { clearIsolate(); },
    isolated: () => iso,
    hiddenCount: () => (mode === 'detail' ? det?.hidden.size : body?.hidden?.size) || 0,
    setMode(m) {
      if (m === 'detail' && !det) return;
      iso = null; isoSet = null; isoName = ''; isoView = null; mode = m; lit.hover = ''; lit.selected = '';
      controls.minDistance = m === 'detail' ? 0.25 : 0.6;
      if (body) body.root.visible = m === 'basic';
      if (det) det.root.visible = m === 'detail';
      applyLayers(); paint();
      if (body || det) home();
    },
    highlight(next) { Object.assign(lit, next); paint(); },
    rotate(angle) {
      stopIdle();
      const offset = camera.position.clone().sub(controls.target).applyAxisAngle(new THREE.Vector3(0, 1, 0), angle);
      camera.position.copy(controls.target).add(offset); controls.update(); draw();
    },
    zoom(factor) {
      stopIdle();
      const offset = camera.position.clone().sub(controls.target).multiplyScalar(factor);
      offset.setLength(THREE.MathUtils.clamp(offset.length(), controls.minDistance, 8));
      camera.position.copy(controls.target).add(offset); controls.update(); draw();
    },
    reset: () => { stopIdle(); if (body) home(); }
  };
  return api;
}
