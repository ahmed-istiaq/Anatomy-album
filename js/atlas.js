// Interactive body atlas: a schematic figure (not to scale) whose regions open the matching videos.
(function () {
  const { esc, local } = window.AV;

  const skin = `<path d="M150 14c21 0 33 17 33 40 0 17-6 31-15 39l1 16c10 7 30 9 45 16 13 7 17 20 19 36l7 56 11 52 14 62c2 9 8 16 9 27 1 9-4 12-7 4l-5-13 1 26c0 8-6 8-7 0l-3-20-2 22c-1 8-7 7-7-1l1-24-6 14c-4 7-9 4-6-4l7-20-2-19-19-58-9-48-12-36-5 58c-2 25 9 38 12 62 3 25-3 55-6 82l-4 46c6 26 5 49-1 78l-6 54 13 22c4 8-2 11-12 10l-16-2c-6-2-4-10-3-20l-2-62c-5-18-5-34-2-50l-6-86-5-30-5 30-6 86c3 16 3 32-2 50l-2 62c1 10 3 18-3 20l-16 2c-10 1-16-2-12-10l13-22-6-54c-6-29-7-52-1-78l-4-46c-3-27-9-57-6-82 3-24 14-37 12-62l-5-58-12 36-9 48-19 58-2 19 7 20c3 8-2 11-6 4l-6-14 1 24c0 8-6 9-7 1l-2-22-3 20c-1 8-7 8-7 0l1-26-5 13c-3 8-8 5-7-4 1-11 7-18 9-27l14-62 11-52 7-56c2-16 6-29 19-36 15-7 35-9 45-16l1-16c-9-8-15-22-15-39 0-23 12-40 33-40z"/>`;

  const rib = (y, w) => `<path d="M147 ${y}c-${w * 0.6}-8 -${w} 6 -${w} 22M153 ${y}c${w * 0.6}-8 ${w} 6 ${w} 22"/>`;
  const limb = d => `<path d="${d}"/>`;
  const skeleton = [
    '<path d="M150 24c17 0 25 13 25 29 0 11-5 17-9 21v9c-4 7-28 7-32 0v-9c-4-4-9-10-9-21 0-16 8-29 25-29z"/><circle cx="140" cy="58" r="5"/><circle cx="160" cy="58" r="5"/>',
    '<path class="spine" d="M150 92V300"/><path d="M146 117c-14-4-28 0-44 9M154 117c14-4 28 0 44 9"/>',
    rib(132, 27), rib(146, 33), rib(160, 37), rib(174, 37), rib(188, 34), rib(202, 29),
    '<path d="M150 288c-10-9-30-14-40-6-4 17 6 36 23 40l17 9 17-9c17-4 27-23 23-40-10-8-30-3-40 6z"/>',
    limb('M101 128 84 208M84 213 66 276M90 213 73 278M199 128l17 80M216 213l18 63M210 213l17 65'),
    limb('M128 318l-4 130M122 460l-1 112M131 461l-4 111M172 318l4 130M178 460l1 112M169 461l4 111'),
    '<circle cx="123" cy="453" r="6"/><circle cx="177" cy="453" r="6"/>'
  ].join('');

  const arteries = 'M150 186c-2-22 20-28 17-6l-9 40v62l-24 34-5 126-2 122M158 282l18 34 5 126 2 122M160 166c-4-26-12-30-12-50l-3-42M148 130c-18-4-36-4-42 6l-15 74-20 68M157 130c18-4 31-4 37 6l15 74 20 68M158 240l-22 8M158 252l24 10';
  const veins = 'M141 74l1 62v150l-18 36-4 126 1 122M142 286l26 36 5 120-1 124M142 140c-20-6-34-4-40 4l-19 70-19 66M142 140c24-10 48-6 56 6l19 68 19 62';
  const nerves = 'M150 60V268M150 104c-20 8-34 20-46 26l-20 80-22 72M150 112c-22 8-32 26-40 38l-18 62-18 68M150 104c20 8 34 20 46 26l20 80 22 72M150 150l-30 10M150 150l30 10M150 170l-32 14M150 170l32 14M150 190l-30 16M150 190l30 16M150 268l-20 56-8 124-4 120M150 268l20 56 8 124 4 120M150 276l-12 52 2 90M150 276l12 52-2 90';

  const regions = [
    ['Neuroanatomy', '<ellipse cx="150" cy="46" rx="31" ry="31"/>'],
    ['Head and Neck', '<path d="M120 70h60l-9 25v15h-42V95z"/>'],
    ['Thorax', '<path d="M112 114h76l6 40-8 66h-72l-8-66z"/>'],
    ['Abdomen', '<path d="M115 224h70l-5 40 6 24h-72l6-24z"/>'],
    ['Pelvis and Perineum', '<path d="M113 292h74l8 34-30 16h-30l-30-16z"/>'],
    ['Upper Limb', '<path d="M106 122 84 134l-10 70-28 112 20 6 30-106 14-52zM194 122l22 12 10 70 28 112-20 6-30-106-14-52z"/>'],
    ['Lower Limb', '<path d="M112 334l34 12-8 108-4 134h-30l6-134zM188 334l-34 12 8 108 4 134h30l-6-134z"/>']
  ];

  const svg = d => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const ICON = {
    book: svg('<path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5z"/><path d="M5 19.5A1.5 1.5 0 0 0 6.5 21H19v-3"/>'),
    search: svg('<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>'),
    chevron: svg('<path d="M6 9l6 6 6-6"/>'),
    close: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
    eye: svg('<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>'),
    iso: svg('<circle cx="12" cy="12" r="3.2"/><path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3"/>'),
    pin: svg('<path d="M12 21s-6-5.6-6-10.5a6 6 0 0 1 12 0C18 15.4 12 21 12 21z"/><circle cx="12" cy="10.5" r="2.2"/>'),
    flag: svg('<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>'),
    route: svg('<circle cx="5" cy="6" r="2.2"/><circle cx="19" cy="18" r="2.2"/><path d="M7 6h7a3 3 0 0 1 0 6h-4a3 3 0 0 0 0 6h7"/>'),
    play: svg('<path d="M8 5.5v13l11-6.5z"/>'),
    drop: svg('<path d="M12 3.2s6 6.3 6 10.3a6 6 0 0 1-12 0c0-4 6-10.3 6-10.3z"/>'),
    bolt: svg('<path d="M13 2.5 5 13.5h6l-1 8 8-11h-6z"/>'),
    spark: svg('<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z"/>'),
    alert: svg('<path d="M12 3.5 2.8 19.5h18.4zM12 10v4.5M12 17.2v.1"/>'),
    eyeOff: svg('<path d="M3 3l18 18M10.6 6a10 10 0 0 1 1.4-.1c6 0 9.5 6.1 9.5 6.1a16 16 0 0 1-2.7 3.4M6.5 6.9C4 8.6 2.5 12 2.5 12s3.5 6.5 9.5 6.5c1.6 0 3-.4 4.2-1M9.9 9.9a3 3 0 0 0 4.2 4.2"/>')
  };
  const LAYERS = [['skeleton', 'Skeleton'], ['muscles', 'Muscles'], ['organs', 'Organs'], ['vessels', 'Vessels'], ['nerves', 'Nerves']];
  const LAYER_COLOR = { skeleton: '#e9eef2', muscles: '#ff8f7a', organs: '#3ed6b0', vessels: '#ff6b6b', nerves: '#ffd166', joints: '#ff9a3c' };
  const DEFAULT = ['skeleton', 'organs', 'vessels'];
  const DETAIL_DEFAULT = ['skeletal', 'cardiac', 'respiratory', 'digestive', 'arterial', 'venous'];

  // Detailed model: the study region of a part, from its name and height above the feet (approximate).
  function regionOfDetail(name, system, height) {
    const n = name.toLowerCase(), h = height || 1;
    if (/brain|cerebr|cerebell|spinal cord|pituitary|meninge|thalam|ventricle of/.test(n)) return 'Neuroanatomy';
    if (/hand|finger|thumb|forearm|radius|ulna|humer|arm\b|shoulder|clavic|scapul|deltoid|biceps|triceps|carpal|wrist|elbow/.test(n) && !/forearm.*vessel/.test(n) && h > 0.75) return 'Upper Limb';
    if (/foot|toe|leg\b|thigh|femur|femoral|tibi|fibul|patell|knee|calf|ankle|tarsal|gluteus|hamstring|quadriceps|gastrocnem|soleus/.test(n) || h < 0.7) return 'Lower Limb';
    if (/pelvi|bladder|prostate|testis|penis|scrotum|rectum|anal canal|anus|ureter|urethra|sacr|coccy|ilium|ischi|pubi/.test(n)) return 'Pelvis and Perineum';
    if (/\brib\b|sternum|thoracic|clavic|costal|heart|lung|bronch|trache|esophag|thymus|diaphragm|pericard|pleura/.test(n)) return 'Thorax';
    if (h > 1.45) return 'Head and Neck';
    if (/stomach|liver|intestin|colon|kidney|spleen|pancrea|gall|duoden|jejun|ileum|ileal|cecum|appendix|adrenal|lumbar|abdomin|mesent/.test(n)) return 'Abdomen';
    if (h < 0.95) return 'Pelvis and Perineum';
    if (h < 1.15) return 'Abdomen';
    return 'Thorax';
  }
  const layersOn = () => local.get('av_layers3d', DEFAULT);

  // Which study region a 3D structure belongs to. `height` is metres above the feet.
  function regionOf(key, height) {
    const is = re => re.test(key);
    if (is(/^(brain|brainstem|cerebellum|pituitary|spinal_cord|cranial_nerves)$/)) return 'Neuroanatomy';
    if (is(/^(skull|mandible|teeth|eye_|larynx|pharynx|tongue|trachea|salivary|spine_cervical|neck_|carotid|arteries_head)/)) return 'Head and Neck';
    if (is(/^(clavicle|scapula|humerus|forearm|hand_|deltoid|rotator|shoulder|upper_arm|arteries_arm|veins_arm)/)) return 'Upper Limb';
    if (is(/^(femur|patella|lower_leg|foot_|gluteal|hamstrings|quadriceps|adductors|calf|shin_|arteries_leg|veins_leg)/)) return 'Lower Limb';
    if (is(/^(pelvis|pelvic_floor|bladder|uterus|ovary|fallopian|vagina|prostate|reproductive|arteries_pelvis|veins_pelvis)/)) return 'Pelvis and Perineum';
    if (is(/^(liver|stomach|small_intestine|colon|spleen|kidney|adrenal|pancreas|gallbladder|appendix|ureter|spine_lumbar|abdominal|arteries_abdomen|veins_abdomen|vena_cava_inferior|iliopsoas)/)) return 'Abdomen';
    if (key === 'aorta' || key.startsWith('back_muscles')) return height && height < 1.15 ? 'Abdomen' : 'Thorax';
    return 'Thorax';
  }

  // Adjectives used in video titles for the same organ.
  const SYNONYMS = { liver: ['hepatic'], kidney: ['renal'], heart: ['cardiac', 'coronary', 'pericard'], lung: ['pulmonary'], brain: ['cerebral'], larynx: ['laryngeal'], bladder: ['vesical'], stomach: ['gastric'], spleen: ['splenic'] };

  const link = region => '#/library?region=' + encodeURIComponent(region);

  function markup() {
    const on = layersOn(), sex = local.get('av_sex', 'male');
    return `<div class="atlas">
      <div class="mode-switch" data-mode="basic" role="group" aria-label="3D model detail">
        <button type="button" data-mode="basic" aria-pressed="true">Basic model</button>
        <button type="button" data-mode="detail" aria-pressed="false">Detailed model <em>(heavy)</em></button>
        <button type="button" class="fs-open" aria-label="Full screen"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg><span>Full screen</span></button>
      </div>
      <div class="stage">
        <div class="flat"><svg viewBox="18 0 264 610" role="group" aria-label="Body atlas. Choose a region to see its videos.">
          <g class="skin">${skin}</g>
          <g class="layer skeleton ${on.includes('skeleton') ? 'on' : ''}">${skeleton}</g>
          <g class="layer vessels ${on.includes('vessels') ? 'on' : ''}"><path class="vein" d="${veins}"/><path class="artery" d="${arteries}"/></g>
          <g class="layer nerves ${on.includes('nerves') ? 'on' : ''}"><path d="${nerves}"/></g>
          ${regions.map(([name, shape]) => `<a class="hot" href="${link(name)}" data-hot="${name}" aria-label="${name}">${shape}</a>`).join('')}
        </svg></div>
        <div class="three"></div>
        <button class="pill load" id="load3d">Load 3D body (8 MB)</button>
        <button class="pill grab nudge" id="grab" type="button" hidden><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg><span>Explore in 3D</span></button>
        <div class="fs-mode"><button type="button" class="fs-mode-btn" aria-expanded="false" aria-haspopup="true" aria-label="Switch 3D model"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3 4 7.5v9L12 21l8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9"/></svg><span>Basic</span><svg class="fs-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button>
          <div class="fs-mode-pop" role="menu" hidden><button type="button" role="menuitemradio" data-fsm="basic" aria-checked="true">Basic model</button><button type="button" role="menuitemradio" data-fsm="detail" aria-checked="false">Detailed model <em>heavy</em></button></div></div>
        <button class="fs-close" id="fsclose" type="button" aria-label="Close 3D view" hidden><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
        <div class="layers" role="group" aria-label="Dissection layers">${LAYERS.map(([k, n]) => `<button data-layer="${k}" aria-pressed="${on.includes(k)}"><i></i>${n}</button>`).join('')}</div>
        <div class="layers dlayers" role="group" aria-label="Body systems"></div>
        <div class="viewbar" hidden>
          <span class="seg sx" role="group" aria-label="Body"><button data-sex="male" aria-pressed="${sex === 'male'}">Male</button><button data-sex="female" aria-pressed="${sex === 'female'}">Female</button></span>
          <span class="seg ctl"><button data-view="left" aria-label="Rotate left">⟲</button><button data-view="right" aria-label="Rotate right">⟳</button><button data-view="in" aria-label="Zoom in">+</button><button data-view="out" aria-label="Zoom out">−</button><button data-view="reset">Reset</button></span>
        </div>
        <div class="picked" hidden></div>
        <div class="notes-sheet" role="dialog" aria-label="Study notes" hidden></div>
        <div class="finder" hidden>
          <button type="button" class="find-btn" aria-haspopup="listbox" aria-expanded="false"><b class="find-ic">${ICON.search}</b><span>Find a structure</span><em class="find-n"></em>${ICON.chevron}</button>
          <button type="button" class="find-x" aria-label="Clear selection" hidden>${ICON.close}</button>
          <div class="find-pop" hidden>
            <label class="find-field">${ICON.search}<input type="search" placeholder="Search structures" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Search structures" role="combobox" aria-expanded="true" aria-controls="find-list"></label>
            <div class="find-chips" role="group" aria-label="Filter by system"></div>
            <ul class="find-list" id="find-list" role="listbox" aria-label="Structures"></ul>
            <p class="find-empty" hidden>No structure matches your search.</p>
            <p class="find-hint" aria-hidden="true"><span><kbd>&uarr;</kbd><kbd>&darr;</kbd> move</span><span><kbd>Enter</kbd> select</span><span><kbd>Esc</kbd> close</span></p>
          </div>
        </div>
        <button type="button" class="unhide" hidden>${ICON.eye}<span></span></button>
        <button type="button" class="iso-chip" hidden aria-label="Exit isolate">${ICON.iso}<span></span><b>${ICON.close}</b></button>
        <div class="coach" hidden aria-hidden="true">
          <div class="lesson"><span class="demo one"><i></i></span><p><b>1 finger</b>Drag to spin</p></div>
          <div class="lesson"><span class="demo two"><i></i><i></i></span><p><b>2 fingers</b>Drag to move, pinch to zoom</p></div>
        </div>
      </div>
    </div>`;
  }

  let viewerPromise;
  const viewer = async () => {
    // A viewer whose GPU context was taken away stays blank for good, so build a fresh one.
    if (viewerPromise) {
      const old = await viewerPromise.catch(() => null);
      if (old && old.isLost && old.isLost()) { viewerPromise = null; old.destroy(); }
    }
    return makeViewer();
  };
  const makeViewer = () => (viewerPromise ||= import('./atlas3d.js?v=202612202230').then(m => m.createViewer()).catch(e => { viewerPromise = null; throw e; }));

  // stats: { region: { total, studied } }, videos: published list
  function bind(root, stats, videos) {
    const q = s => root.querySelector(s);
    {
      const fsb = root.querySelector('.fs-open'), s = root.querySelector('.stage');
      fsb.addEventListener('click', () => {
        if (s._setFull) return s._setFull(!s.classList.contains('full'));
        const on = s.classList.toggle('full'), x = root.querySelector('#fsclose');   // 3D not ready yet: plain toggle
        document.documentElement.classList.toggle('fs3d', on); x.hidden = !on; x.onclick = () => fsb.click();
      });
    }
    const atlas = q('.atlas'), info = q('#region-info'), picked = q('.picked'), idle = info.innerHTML;
    let live = null;

    const show = (name, structure) => {
      const s = stats[name];
      info.innerHTML = name ? `<b>${esc(structure || name)}</b><span>${structure ? esc(name) + ': ' : ''}${s.total} ${s.total === 1 ? 'video' : 'videos'}, ${s.studied} studied</span>` : idle;
      root.querySelectorAll('[data-hot]').forEach(h => h.classList.toggle('lit', h.dataset.hot === name));
    };
    root.querySelectorAll('[data-hot]').forEach(h => {
      h.addEventListener('pointerenter', () => show(h.dataset.hot));
      h.addEventListener('pointerleave', () => show(''));
      h.addEventListener('focus', () => show(h.dataset.hot));
      h.addEventListener('blur', () => show(''));
    });

    root.querySelectorAll('[data-layer]').forEach(b => b.onclick = () => {
      const on = b.getAttribute('aria-pressed') !== 'true';
      b.setAttribute('aria-pressed', on);
      root.querySelector('g.layer.' + b.dataset.layer)?.classList.toggle('on', on);
      const all = [...root.querySelectorAll('[data-layer][aria-pressed=true]')].map(x => x.dataset.layer);
      local.set('av_layers3d', all);
      live?.setLayers(all);
    });

    const detailOn = () => live && live.getMode() === 'detail';
    const regionFor = hit => { const d = live.describe(hit.key); return detailOn() ? regionOfDetail(d.label, d.system, hit.height) : regionOf(hit.key, hit.height); };

    const isoLabel = k => { const w = live && live.wholeOf ? live.wholeOf(k) : ''; return w ? `Isolate ${w.toLowerCase()}` : 'Isolate'; };
    function select(hit) {
      live.highlight({ selected: hit?.key || '' });
      picked.hidden = !hit;
      if (!hit) { fnd.label(''); openNotes(false); sheet.innerHTML = ''; refreshIso(); return show(''); }
      const name = live.describe(hit.key).label, region = regionFor(hit);
      fnd.label(name);
      const term = (detailOn() ? name.replace(/\b(left|right)\b\s*/gi, '') : name).replace(/\s*\(.*\)$/, '').toLowerCase();
      const words = detailOn() ? [term, term.split(' of ')[0]] : [term, ...(SYNONYMS[hit.key.replace(/_[lr]$/, '')] || [])];
      const matches = videos.filter(v => { const text = [v.title, v.subcategory, (v.structures || []).join(' ')].join(' ').toLowerCase(); return words.some(w => text.includes(w)); }).slice(0, 3);
      show(region, name);
      let note;
      if (detailOn()) {
        const w = AV.notes.byName(name), a = AV.notes.auto ? AV.notes.auto(name, live.describe(hit.key).system) : null;
        note = (w && name.trim().split(/\s+/).length <= 3 && !/\b(artery|vein|duct|nerve|lobe|muscle)\b/i.test(name)) ? w : (a && !a.generic ? a : (w || a));
      } else note = AV.notes.byKey(hit.key);
      const linksHtml = `${matches.map(v => `<a href="#/video/${encodeURIComponent(v.id)}">${esc(v.title)}</a>`).join('')}<a class="all" href="${link(region)}">All ${esc(region)} videos</a>`;
      const hideBtn = `<button type="button" class="pk-hide" data-hide="${esc(hit.key)}">${ICON.eyeOff}Hide</button>`;
      const isoOn = live.isolated() === String(hit.key);
      const isoBtn = `<button type="button" class="pk-iso" data-iso="${esc(hit.key)}" aria-pressed="${isoOn}">${ICON.iso}<span>${isoOn ? 'Exit isolate' : isoLabel(hit.key)}</span></button>`;
      picked.innerHTML = `<b>${esc(name)}</b>${linksHtml}<div class="pk-row"><button type="button" class="pk-notes-btn" data-notes>${ICON.book}Study notes</button>${isoBtn}</div>${hideBtn}`;
      const d = live.describe(hit.key), color = detailOn() ? ((live.detailInfo().systems.find(x => x.id === d.system) || {}).color) : LAYER_COLOR[d.system];
      sheet.style.setProperty('--c', color || 'var(--cyan)');
      sheet.dataset.name = name;
      const CARDS = note && note.muscle
        ? [['d', 'Muscle group', 'book', 'wide'], ['o', note.ol || 'Origin', 'pin', note.i ? '' : 'wide'], ['i', 'Insertion', 'flag', ''], ['act', 'Action', 'spark', 'wide'], ['n', 'Nerve supply', 'bolt', ''], ['a', 'Blood supply', 'drop', ''], ['c', 'Clinical', 'alert', 'wide warn']]
        : [['d', 'Description', 'book', 'wide'], ['p', note && note.pk === 'vein' ? 'Route to the heart' : 'Route from the heart', 'route', 'wide route'], ['a', 'Blood supply', 'drop', ''], ['n', 'Nerve supply', 'bolt', ''], ['k', 'Key points', 'spark', 'wide'], ['c', 'Clinical', 'alert', 'wide warn']];
      const sysName = detailOn() ? ((live.detailInfo().systems.find(x => x.id === d.system) || {}).name || '') : (LAYERS.find(l => l[0] === d.system) || [0, ''])[1];
      const chips = matches.map(v => `<a class="ns-chip" href="#/video/${encodeURIComponent(v.id)}">${ICON.play}<span>${esc(v.title)}</span></a>`).join('') + `<a class="ns-chip all" href="${link(region)}"><span>All ${esc(region)} videos</span></a>`;
      sheet.innerHTML = `<button type="button" class="ns-grip" data-notes-close aria-label="Close study notes"><i></i></button>
        <div class="ns-head"><div><div class="ns-tags">${sysName ? `<em class="ns-sys"><i></i>${esc(sysName)}</em>` : ''}<em class="ns-reg">${esc(region)}</em></div><h4>${esc(name)}</h4></div><button type="button" class="ns-x" data-notes-close aria-label="Close study notes">${ICON.close}</button></div>
        <div class="ns-body">${note ? `<div class="ns-grid">${CARDS.filter(([k]) => note[k]).map(([k, t, ic, cls], i) => `<section class="ns-card ${cls}" style="--i:${i}"><h5>${ICON[ic]}${t}</h5>${k === 'p' ? `<ol class="ns-route">${note.p.map(x => `<li>${esc(x)}</li>`).join('')}</ol>` : `<p>${esc(note[k])}</p>`}</section>`).join('')}</div>` : '<p class="ns-none">No study notes for this part yet. Notes are available for the main organs, bones, muscle groups and vessels.</p>'}
          <div class="ns-chips">${chips}</div>
          <p class="ns-foot">${note && note.auto ? 'Short revision notes written for this site. Some lines are general for this type of structure.' : 'Short revision notes written for this site.'} Check your own textbook for exam answers.</p></div>
        <div class="ns-acts">${isoBtn.replace('pk-iso', 'pk-iso main')}${hideBtn}</div>`;
      if (live.isolated() != null && !isoOn) { live.isolate(hit.key); refreshIso(); }
      openNotes(true);
    }
    const sheet = q('.notes-sheet'), stageEl = q('.stage');
    function openNotes(on) {
      sheet.hidden = !on; stageEl.classList.toggle('notes-open', on);
      if (on) sheet.querySelector('.ns-body').scrollTop = 0;
    }
    document.addEventListener('keydown', e => {
      if (e.key !== 'Escape' || !stageEl.isConnected || sheet.hidden) return;
      e.stopImmediatePropagation(); openNotes(false);
    }, true);
    // Swipe the sheet down from its handle or header to close it.
    (() => {
      let y0 = null, dy = 0;
      sheet.addEventListener('pointerdown', e => { if (e.target.closest('.ns-grip,.ns-head') && !e.target.closest('.ns-x')) { y0 = e.clientY; dy = 0; sheet.style.transition = 'none'; } });
      window.addEventListener('pointermove', e => { if (y0 === null) return; dy = Math.max(0, e.clientY - y0); sheet.style.transform = `translateY(${dy}px)`; });
      const end = () => { if (y0 === null) return; y0 = null; sheet.style.transition = ''; sheet.style.transform = ''; if (dy > 70) openNotes(false); };
      window.addEventListener('pointerup', end); window.addEventListener('pointercancel', end);
    })();
    stageEl.addEventListener('click', e => {
      if (e.target.closest('[data-notes-close]')) openNotes(false);
      else if (e.target.closest('[data-notes]') && sheet.innerHTML) openNotes(true);
    });

    // Searchable structure finder (replaces the plain select).
    const fnd = (() => {
      const box = q('.finder'), btn = box.querySelector('.find-btn'), text = btn.querySelector('span'), pop = box.querySelector('.find-pop'), count = btn.querySelector('.find-n');
      const input = box.querySelector('input'), list = box.querySelector('.find-list'), empty = box.querySelector('.find-empty'), x = box.querySelector('.find-x'), chips = box.querySelector('.find-chips');
      let items = [], shown = [], active = -1, chip = '', onpick = () => {};
      const recentKey = () => 'av_recent_' + (live && live.getMode());
      const recent = () => { const ids = local.get(recentKey(), []); return ids.map(v => items.find(i => i.value === v)).filter(Boolean).slice(0, 4); };
      const mark = (t, k) => { const i = k ? t.toLowerCase().indexOf(k) : -1; return i < 0 ? esc(t) : `${esc(t.slice(0, i))}<mark>${esc(t.slice(i, i + k.length))}</mark>${esc(t.slice(i + k.length))}`; };
      const groups = () => { const g = []; items.forEach(i => { if (!g.some(x => x.name === i.group)) g.push({ name: i.group, color: i.color }); }); return g; };
      const drawChips = () => {
        chips.innerHTML = [{ name: '', label: 'All' }, ...groups().map(g => ({ name: g.name, label: g.name, color: g.color }))]
          .map(c => `<button type="button" tabindex="-1" data-chip="${esc(c.name)}" aria-pressed="${c.name === chip}">${c.color ? `<i style="--c:${c.color}"></i>` : ''}${esc(c.label)}</button>`).join('');
      };
      const row = (it, i, k) => `<li role="option" id="fo${i}" data-i="${i}" aria-selected="${i === active}"><i class="fd" style="--c:${it.color || 'var(--cyan)'}"></i><span>${mark(it.label, k)}</span>${k && !chip ? `<em>${esc(it.group)}</em>` : ''}</li>`;
      const render = () => {
        const k = input.value.trim().toLowerCase();
        let res = chip ? items.filter(i => i.group === chip) : items, html = '';
        if (k) res = res.filter(i => i.label.toLowerCase().includes(k)).sort((a, b) => (b.label.toLowerCase().startsWith(k) - a.label.toLowerCase().startsWith(k)) || a.label.localeCompare(b.label)).slice(0, 80);
        const rec = !k && !chip ? recent() : [];
        shown = [...rec, ...res];
        active = (k || rec.length) && shown.length ? 0 : -1;
        let last = null;
        if (rec.length) html += `<li class="fg" role="presentation">Recent</li>` + rec.map((it, i) => row(it, i, '')).join('');
        res.forEach((it, j) => {
          const i = rec.length + j;
          if (!k && !chip && it.group !== last) { last = it.group; html += `<li class="fg" role="presentation">${esc(it.group)}</li>`; }
          html += row(it, i, k);
        });
        list.innerHTML = html; list.scrollTop = 0;
        empty.hidden = shown.length > 0;
      };
      const setActive = n => {
        if (!shown.length) return;
        active = Math.max(0, Math.min(shown.length - 1, n));
        list.querySelectorAll('[aria-selected=true]').forEach(e => e.setAttribute('aria-selected', 'false'));
        const el = list.querySelector(`#fo${active}`); el.setAttribute('aria-selected', 'true'); el.scrollIntoView({ block: 'nearest' });
        input.setAttribute('aria-activedescendant', el.id);
      };
      const open = () => { pop.hidden = false; btn.setAttribute('aria-expanded', 'true'); input.value = ''; chip = ''; drawChips(); render(); input.focus({ preventScroll: true }); };
      const close = () => { pop.hidden = true; btn.setAttribute('aria-expanded', 'false'); };
      const pick = i => {
        const it = shown[i]; if (!it) return;
        local.set(recentKey(), [it.value, ...local.get(recentKey(), []).filter(v => v !== it.value)].slice(0, 6));
        close(); text.textContent = it.label; box.classList.add('has'); x.hidden = false; onpick(it.value);
      };
      const label = t => { text.textContent = t || 'Find a structure'; box.classList.toggle('has', !!t); x.hidden = !t; };
      btn.addEventListener('click', () => (pop.hidden ? open() : close()));
      x.addEventListener('click', () => { label(''); onpick(''); });
      input.addEventListener('input', render);
      chips.addEventListener('click', e => { const c = e.target.closest('[data-chip]'); if (!c) return; chip = c.dataset.chip; drawChips(); render(); input.focus({ preventScroll: true }); });
      chips.addEventListener('pointerdown', e => e.preventDefault());
      input.addEventListener('keydown', e => {
        if (e.key === 'ArrowDown') { e.preventDefault(); setActive(active + 1); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(active - 1); }
        else if (e.key === 'Enter') { e.preventDefault(); pick(Math.max(active, 0)); }
        else if (e.key === 'Escape') { e.stopPropagation(); close(); btn.focus(); }
      });
      list.addEventListener('pointerdown', e => e.preventDefault());   // keep the keyboard open on phones
      list.addEventListener('click', e => { const li = e.target.closest('[data-i]'); if (li) pick(+li.dataset.i); });
      document.addEventListener('pointerdown', e => { if (!box.isConnected) return; if (!pop.hidden && !box.contains(e.target)) close(); });
      return {
        set(v) { items = v; count.textContent = v.length; label(''); close(); },
        label,
        show() { box.hidden = false; },
        onpick(f) { onpick = f; }
      };
    })();
    fnd.onpick(k => {
      if (!k) return select(null);
      const d = live.describe(k);
      // Turn the layer on so the chosen structure is visible.
      const button = q(detailOn() ? `[data-dlayer="${d.system}"]` : `[data-layer="${d.system}"]`);
      if (button?.getAttribute('aria-pressed') === 'false') button.click();
      select({ key: k, height: d.height });
    });
    const basicItems = sex => Object.values(live.info).filter(s => s.system !== 'skin' && s.system !== 'joints' && (!s.sex || s.sex === sex)).map(s => ({ value: s.key, label: s.label, group: (LAYERS.find(l => l[0] === s.system) || [0, s.system])[1], color: LAYER_COLOR[s.system] })).sort((a, b) => a.group.localeCompare(b.group) || a.label.localeCompare(b.label));
    const detailItems = d => d.parts.map((p, i) => ({ value: String(i), label: p.name, group: (d.systems.find(s => s.id === p.system) || { name: p.system }).name, color: (d.systems.find(s => s.id === p.system) || {}).color })).filter((_, i) => d.parts[i].system !== 'integumentary').sort((a, b) => a.group.localeCompare(b.group) || a.label.localeCompare(b.label));

    // Hide one structure at a time, then bring them all back.
    const unhide = q('.unhide'), isochip = q('.iso-chip');
    // Full screen: a small switch for Basic / Detailed that stays collapsed until tapped.
    const fsMode = q('.fs-mode'), fsBtn = fsMode.querySelector('.fs-mode-btn'), fsPop = fsMode.querySelector('.fs-mode-pop');
    const fsOpen = on => { fsPop.hidden = !on; fsBtn.setAttribute('aria-expanded', on); };
    const fsSync = () => {
      const cur = (root.querySelector('.mode-switch button[data-mode][aria-pressed=true]') || {}).dataset;
      const m = cur && cur.mode === 'detail' ? 'detail' : 'basic';
      fsBtn.querySelector('span').textContent = m === 'detail' ? 'Detailed' : 'Basic';
      fsPop.querySelectorAll('[data-fsm]').forEach(b => b.setAttribute('aria-checked', b.dataset.fsm === m));
    };
    new MutationObserver(fsSync).observe(root.querySelector('.mode-switch'), { subtree: true, attributes: true, attributeFilter: ['aria-pressed'] });
    fsBtn.addEventListener('click', e => { e.stopPropagation(); fsOpen(fsPop.hidden); });
    fsPop.addEventListener('click', e => {
      const b = e.target.closest('[data-fsm]'); if (!b) return;
      e.stopPropagation(); fsOpen(false);
      const t = root.querySelector(`.mode-switch button[data-mode="${b.dataset.fsm}"]`); if (t) t.click();
    });
    document.addEventListener('click', e => { if (!fsMode.contains(e.target)) fsOpen(false); });
    new MutationObserver(() => { if (!stageEl.classList.contains('full')) fsOpen(false); }).observe(stageEl, { attributes: true, attributeFilter: ['class'] });
    function refreshIso() {
      const k = live ? live.isolated() : null;
      stageEl.classList.toggle('isolated', k != null);
      isochip.hidden = k == null;
      if (k != null) isochip.querySelector('span').textContent = `Isolated: ${live.isolatedName() || live.describe(k).label}`;
      stageEl.querySelectorAll('[data-iso]').forEach(b => { const on = String(b.dataset.iso) === String(k); b.setAttribute('aria-pressed', on); b.querySelector('span').textContent = on ? 'Exit isolate' : isoLabel(b.dataset.iso); });
    }
    stageEl.addEventListener('click', e => {
      const b = e.target.closest('[data-iso]'); if (!b || !live) return;
      if (String(live.isolated()) === String(b.dataset.iso)) live.clearIsolate(); else live.isolate(b.dataset.iso);
      refreshIso(); if (!b.closest('.notes-sheet')) return; openNotes(false);
    });
    isochip.addEventListener('click', () => { live.clearIsolate(); refreshIso(); });
    const refreshHidden = () => { const n = live ? live.hiddenCount() : 0; unhide.hidden = !n; unhide.querySelector('span').textContent = `Show ${n} hidden`; };
    stageEl.addEventListener('click', e => {
      const b = e.target.closest('[data-hide]'); if (!b || !live) return;
      if (live.isolated() != null) live.clearIsolate();
      live.hide(b.dataset.hide); select(null); refreshHidden(); refreshIso();
    });
    unhide.addEventListener('click', () => { live.showAll(); refreshHidden(); });

    // Detailed model: the viewer draws it (see detail.js for the loading screen).
    let liveResolve; const liveReady = new Promise(r => { liveResolve = r; });
    const dlOn = () => local.get('av_dlayers', DETAIL_DEFAULT);
    if (window.AV.detail) window.AV.detail.bind(root, {
      viewer: () => liveReady,
      apply(mode) {
        if (!live) return;
        q('.stage').classList.toggle('detail-on', mode === 'detail');
        live.setMode(mode);
        picked.hidden = true; show(''); refreshHidden(); refreshIso();
        if (mode === 'detail') {
          const d = live.detailInfo(), on = dlOn(), box = q('.dlayers');
          box.innerHTML = d.systems.map(s => `<button type="button" data-dlayer="${s.id}" style="--c:${s.color}" aria-pressed="${on.includes(s.id)}"><i></i>${esc(s.name)}</button>`).join('');
          live.setLayers(on);
          fnd.set(detailItems(d));
        } else {
          fnd.set(basicItems(local.get('av_sex', 'male')));
        }
      },
      free: () => live && live.disposeDetail()
    });
    q('.dlayers').addEventListener('click', e => {
      const b = e.target.closest('[data-dlayer]'); if (!b) return;
      b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true');
      const all = [...q('.dlayers').querySelectorAll('[aria-pressed=true]')].map(x => x.dataset.dlayer);
      local.set('av_dlayers', all);
      live?.setLayers(all);
    });

    let loading = false, autoDetail = false;
    async function load(sex) {
      if (loading) return;
      loading = true;
      const button = q('#load3d');
      button.hidden = false; button.disabled = true; button.textContent = 'Loading 3D body';
      try {
        const v = await viewer();
        if (!atlas.isConnected) return;
        await v.setSex(sex, p => { if (p !== null) button.textContent = `Loading 3D body ${p}%`; });
        if (!atlas.isConnected) return;
        live = v; liveResolve(v);
        // If the context is lost while this page is open and does not come back, draw the page again with a fresh viewer.
        v.onLost(() => setTimeout(() => { if (atlas.isConnected && v.isLost()) { try { local.set('av_model', 'basic'); } catch (e) {} window.dispatchEvent(new HashChangeEvent('hashchange')); } }, 1500));
        v.setLayers(layersOn());
        v.highlight({ hover: '', selected: '' });
        v.attach(q('.three'), {
          onSelect: select,
          onHover: hit => { v.highlight({ hover: hit?.key || '' }); if (picked.hidden) show(hit ? regionFor(hit) : '', hit && v.describe(hit.key).label); }
        });
        atlas.classList.add('is3d');
        // Phones: the body on the page is a preview (page scrolls normally). "Explore in 3D" opens it full screen, where dragging never scrolls.
        const gb = q('#grab'), xb = q('#fsclose'), coach = q('.coach'), stage = q('.stage');
        const phone = matchMedia('(max-width: 640px)');
        let setFull = on => stage._setFull && stage._setFull(on);
        if (!stage._setFull) {
        var ct, full = false, slots = [];
        const mover = ['.layers', '.dlayers', '.viewbar', '.picked'];
        // Step-by-step tutorial: step 1 teaches one-finger spin, and once the user does it, step 2 teaches two fingers. Then it disappears.
        const lessons = coach.querySelectorAll('.lesson');
        const pts = new Map(); let step = -1, fallback;
        const show = n => {
          step = n; clearTimeout(fallback);
          if (n < 0 || n > 1) { coach.hidden = true; step = -1; return; }
          lessons.forEach((l, i) => { l.hidden = i !== n; });
          coach.hidden = false; coach.style.animation = 'none'; void coach.offsetWidth; coach.style.animation = '';
          fallback = setTimeout(() => show(n + 1), 20000); // never leave it stuck on screen
        };
        // Mouse users get the same two lessons, worded for a mouse. Inline, the wheel scrolls the page, so zoom needs Ctrl.
        // Any device that has a mouse or trackpad gets mouse wording; the first real touch or click switches the wording to match what the visitor is using.
        let mouse = matchMedia('(any-pointer: fine)').matches && matchMedia('(any-hover: hover)').matches;
        const words = () => {
          lessons[1].querySelector('.demo').classList.toggle('mouse', mouse);   // one dot for a mouse, two dots for two fingers
          lessons[0].querySelector('p').innerHTML = mouse ? '<b>Click and drag</b>Drag to spin' : '<b>1 finger</b>Drag to spin';
          lessons[1].querySelector('p').innerHTML = !mouse ? '<b>2 fingers</b>Drag to move, pinch to zoom' : full ? '<b>Scroll</b>Zoom in and out. Right-click drag to move' : '<b>Ctrl + scroll</b>Zoom. Right-click drag to move';
        };
        ['pointerdown', 'pointermove'].forEach(ev => stage.addEventListener(ev, e => {
          const m = e.pointerType === 'mouse';
          if (m !== mouse && (e.pointerType === 'mouse' || e.pointerType === 'touch' || e.pointerType === 'pen')) { mouse = m; words(); }
        }, true));
        const tut = { start() { pts.clear(); words(); show(0); }, stop() { show(-1); } };
        const far = (e, p) => Math.hypot(e.clientX - p.x, e.clientY - p.y) > 24;
        stage.addEventListener('pointerdown', e => { pts.set(e.pointerId, { x: e.clientX, y: e.clientY, btn: e.button }); }, true);
        const drop = e => pts.delete(e.pointerId);
        stage.addEventListener('pointerup', drop, true); stage.addEventListener('pointercancel', drop, true);
        stage.addEventListener('pointermove', e => {
          if (step < 0) return;
          const p = pts.get(e.pointerId); if (!p || !far(e, p)) return;
          if (e.pointerType === 'mouse') {
            if (step === 0 && p.btn === 0) show(1);
            else if (step === 1 && p.btn !== 0) show(2);
          } else if (step === 0 && pts.size === 1) show(1);
          else if (step === 1 && pts.size >= 2) show(2);
        }, true);
        stage.addEventListener('wheel', () => { if (step === 1) show(2); }, { capture: true, passive: true });
        stage._setFull = on => {
          full = on;
          stage.classList.toggle('full', on); document.documentElement.classList.toggle('fs3d', on);
          xb.hidden = !on; gb.hidden = on;
          if (v.setGrab) v.setGrab(on || !phone.matches);
          if (on) {
            if (phone.matches) slots = mover.map(s => { const el = q(s), ph = document.createComment(s); el.replaceWith(ph); stage.append(el); return [el, ph]; });
            tut.start();
          } else {
            slots.forEach(([el, ph]) => ph.replaceWith(el)); slots = [];
            tut.stop();
          }
          window.dispatchEvent(new Event('resize'));
        };
          // Tablet and desktop: show the same gesture tutorial once when the body appears.
          if (!phone.matches) {
            tut.start();
          }
          stage.addEventListener('click', e => { if (phone.matches && !stage.classList.contains('full') && !e.target.closest('button') && !e.target.closest('a')) stage._setFull(true); });
          document.addEventListener('keydown', e => { if (e.key === 'Escape' && stage.classList.contains('full')) stage._setFull(false); });
          window.addEventListener('hashchange', () => { if (stage.classList.contains('full')) stage._setFull(false); });
        }
        const isFull = stage.classList.contains('full');
        if (v.setGrab) v.setGrab(isFull || !phone.matches);
        gb.hidden = !phone.matches || isFull;
        gb.onclick = () => setFull(true);
        xb.onclick = () => setFull(false);
        q('.viewbar').hidden = false;
        button.hidden = true;
        fnd.set(basicItems(sex)); fnd.show(); refreshHidden(); refreshIso();
        root.querySelectorAll('[data-sex]').forEach(x => x.setAttribute('aria-pressed', x.dataset.sex === sex));
        local.set('av_sex', sex);
        picked.hidden = true; show('');
        // The Detailed model is the default. The Basic one shows first, then the page switches over unless the visitor chose Basic before.
        if (!autoDetail) {
          autoDetail = true;
          const d = root.querySelector('.mode-switch button[data-mode=detail]');
          if (d && local.get('av_model', 'detail') === 'detail' && d.getAttribute('aria-pressed') !== 'true') setTimeout(() => d.click(), 0);
        }
      } catch (e) {
        console.error(e);
        const why = /Failed to fetch dynamically|module script|MIME/i.test(e.message) ? 'server file type problem' : /WebGL|context/i.test(e.message) ? 'WebGL is off in this browser' : /404|catalog|glb|fetch/i.test(e.message) ? 'models folder missing' : e.message;
        button.textContent = `Could not load 3D (${String(why).slice(0, 60)}). Tap to retry`;
        button.disabled = false;
      } finally { loading = false; }
    }

    q('#load3d').onclick = () => load(local.get('av_sex', 'male'));
    root.querySelectorAll('[data-sex]').forEach(b => b.onclick = () => load(b.dataset.sex));
    root.querySelectorAll('[data-view]').forEach(b => b.onclick = () => ({
      left: () => live.rotate(-Math.PI / 4), right: () => live.rotate(Math.PI / 4), in: () => live.zoom(0.8), out: () => live.zoom(1.25), reset: () => live.reset()
    })[b.dataset.view]());

    // The 3D body loads on its own on every screen; the button only appears if loading fails.
    q('#load3d').hidden = true;
    load(local.get('av_sex', 'male'));
  }

  window.AV.atlas = { markup, bind };
})();
