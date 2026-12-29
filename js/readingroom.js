// Reading Room: an interactive door into the Lamplight Library (https://ahmed-istiaq.github.io/library/).
// Both sites live on the same origin, so this page can read (never write) the visitor's own shelf from the
// library's IndexedDB database and show real titles, page counts and marks. Nothing is uploaded from here.
(function () {
  const LIB = 'https://ahmed-istiaq.github.io/library/';
  const { esc } = window.AV;
  const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  const SAMPLE = [
    { title: 'Thorax and Mediastinum', pages: 212, color: '#7c2d3a', blurb: 'Heart, lungs, great vessels and the mediastinal compartments.' },
    { title: 'Abdomen and Pelvis', pages: 340, color: '#1f5c57', blurb: 'Peritoneum, viscera, vessels and the pelvic floor.' },
    { title: 'Upper Limb', pages: 188, color: '#2f4a7d', blurb: 'Brachial plexus, compartments and joints from shoulder to hand.' },
    { title: 'Lower Limb', pages: 204, color: '#9a6b16', blurb: 'Gluteal region, thigh, leg and the arches of the foot.' },
    { title: 'Head and Neck', pages: 296, color: '#56386b', blurb: 'Skull, cranial nerves, triangles of the neck and the face.' },
    { title: 'Neuroanatomy', pages: 260, color: '#2c2f33', blurb: 'Tracts, nuclei, the ventricles and the blood supply of the brain.' },
    { title: 'Embryology', pages: 164, color: '#8a3b2a', blurb: 'From fertilisation to organ formation, week by week.' }
  ];

  const SHEETS = [
    ['The heart in the chest', 'It lies in the middle mediastinum. The apex points down and to the left and can be felt in the left fifth intercostal space, near the mid-clavicular line.'],
    ['Four chambers', 'The right atrium receives the SVC, IVC and coronary sinus. The right ventricle feeds the pulmonary trunk. The left atrium receives four pulmonary veins. The left ventricle feeds the aorta.'],
    ['Four valves', 'Tricuspid (right atrium to right ventricle), pulmonary, mitral or bicuspid (left atrium to left ventricle) and aortic.'],
    ['Coronary arteries', 'The right and left coronary arteries start from the aortic sinuses. The left divides into the anterior interventricular (LAD) and circumflex branches.'],
    ['Conduction system', 'SA node, then AV node, bundle of His, right and left bundle branches, and Purkinje fibres.'],
    ['Try it yourself', 'Drag a page corner, click either side of the book or press the arrow keys to turn pages. These are sample pages. Your own books open in the library.']
  ];

  // read-only look at the visitor's shelf in the library (never creates or changes the database)
  async function readShelf() {
    try {
      if (!indexedDB || !indexedDB.databases) return null;
      const dbs = await indexedDB.databases();
      if (!dbs.some(d => d.name === 'lamplight')) return null;
      const db = await new Promise((res, rej) => {
        const r = indexedDB.open('lamplight');
        r.onupgradeneeded = e => { e.target.transaction.abort(); };
        r.onsuccess = () => res(r.result); r.onerror = r.onblocked = () => rej(r.error);
      });
      if (!db.objectStoreNames.contains('books')) { db.close(); return null; }
      const stores = db.objectStoreNames.contains('marks') ? ['books', 'marks'] : ['books'];
      const t = db.transaction(stores, 'readonly');
      const books = await new Promise((res, rej) => {
        const out = [], req = t.objectStore('books').openCursor();
        req.onsuccess = () => { const c = req.result; if (!c) return res(out); const b = c.value || {}; out.push({ id: String(b.id), title: String(b.title || 'Untitled'), type: String(b.type || ''), pages: +b.pages || 0, color: /^#[0-9a-f]{6}$/i.test(b.color || '') ? b.color : '#2f4a7d', added: +b.added || 0, shelf: String(b.shelf || '') }); c.continue(); };
        req.onerror = () => rej(req.error);
      });
      let marks = 0;
      if (stores.length > 1) {
        await new Promise(res => {
          const req = t.objectStore('marks').openCursor();
          req.onsuccess = () => {
            const c = req.result; if (!c) return res();
            const v = c.value, bk = books.find(b => b.id === String(c.key));
            if (bk && v && typeof v === 'object') {
              const ink = v.p2 && typeof v.p2 === 'object' ? Object.keys(v.p2).filter(k => Array.isArray(v.p2[k]) && v.p2[k].length).length : 0;
              bk.marked = ink; bk.last = Number.isFinite(+v.last) ? +v.last + 1 : 0; marks += ink;
            }
            c.continue();
          };
          req.onerror = () => res();
        });
      }
      db.close();
      books.sort((a, b) => b.added - a.added);
      return { books, marks };
    } catch (e) { return null; }
  }

  function bookHtml(b, i, n) {
    return `<div class="rr-b" data-i="${i}" style="--c:${b.color};--i:${i}"><div class="rr-bk">
      <div class="rr-face rr-back"></div><div class="rr-face rr-pages"></div><div class="rr-face rr-spine"><span>${esc(b.title)}</span></div><div class="rr-face rr-top"></div>
      <div class="rr-face rr-inner"><b>${esc(b.title)}</b><small>${b.pages ? b.pages + ' pages' : 'Your book'}</small><p>${esc(b.blurb || 'Open it in the library to start reading.')}</p><a class="rr-open" href="${LIB}" target="_blank" rel="noopener">Read it &nearr;</a></div>
      <div class="rr-face rr-cover"><div class="rr-cfront"><i class="rr-gloss"></i><em>${esc(b.title)}</em><small>${b.pages ? b.pages + ' pages' : ''}</small></div><div class="rr-cback"></div></div></div></div>`;
  }

  function render(app) {
    const offs = [];
    app.innerHTML = `<div class="rr" data-lit="on">
      <section class="rr-hero" id="rr-hero">
        <div class="rr-wall" aria-hidden="true"></div><div class="rr-beam" aria-hidden="true"></div>
        <div class="rr-copy"><span class="rr-pill"><i></i>Connected to the Lamplight Library</span>
          <h1>The Reading Room</h1>
          <p>Take a book off the shelf, turn its pages and mark them with pens. Your own PDFs, EPUBs and notes live in the library and stay on your device.</p>
          <div class="rr-cta"><a class="btn" href="${LIB}" target="_blank" rel="noopener">Enter the library &nearr;</a><button class="btn ghost" id="rr-here" type="button">Open it here</button></div></div>
        <button class="rr-lamp" id="rr-lamp" type="button" aria-pressed="true" aria-label="Lamp light"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3h8l3 8H5zM12 11v6M8 21h8M10 17h4"/></svg><span>Lamp</span></button>
        <div class="rr-stage" id="rr-stage" aria-label="Bookshelf. Drag, swipe or use the arrow keys to turn the shelf.">
          <div class="rr-ring" id="rr-ring"></div></div>
        <div class="rr-bar"><button id="rr-prev" type="button" aria-label="Previous book">&lsaquo;</button><span id="rr-cap" aria-live="polite"></span><button id="rr-next" type="button" aria-label="Next book">&rsaquo;</button></div>
        <p class="rr-hint" id="rr-hint">Drag to spin the shelf. Tap the front book to open it.</p>
      </section>

      <section class="rr-sec" id="rr-mine"><h2>Your shelf</h2><div id="rr-mine-body" class="rr-mine"><p class="rr-muted">Looking at your library…</p></div></section>

      <section class="rr-sec rr-two">
        <div class="rr-card"><h2>Turn the pages</h2><p class="rr-muted">A sample book with real page turns. Click a side, drag a corner or press the arrow keys.</p>
          <div class="rr-bookwrap" id="rr-flip" tabindex="0" aria-label="Sample book. Use the left and right arrow keys to turn pages."><div class="rr-spread" id="rr-spread"></div></div>
          <div class="rr-pager"><button id="rr-fp" type="button" aria-label="Previous page">&lsaquo;</button><span id="rr-fn"></span><button id="rr-fnext" type="button" aria-label="Next page">&rsaquo;</button></div></div>
        <div class="rr-card"><h2>Try the pens</h2><p class="rr-muted">Write on the page like in the library. This is only a demo and nothing is saved.</p>
          <div class="rr-tools" id="rr-tools" role="toolbar" aria-label="Pen tools">
            <button data-t="pen" aria-pressed="true" title="Fountain pen"><i style="--k:#1a2d6b"></i>Pen</button>
            <button data-t="pencil" aria-pressed="false" title="Pencil"><i style="--k:#6b7076"></i>Pencil</button>
            <button data-t="yellow" aria-pressed="false" title="Yellow highlighter"><i style="--k:#ffd23f"></i>Yellow</button>
            <button data-t="pink" aria-pressed="false" title="Pink highlighter"><i style="--k:#ff7aa8"></i>Pink</button>
            <button data-t="erase" aria-pressed="false" title="Eraser removes a whole stroke"><i style="--k:#fff"></i>Erase</button>
            <span class="rr-sp"></span><button id="rr-undo" type="button">Undo</button><button id="rr-clear" type="button">Clear</button></div>
          <div class="rr-paper"><svg class="rr-fig" viewBox="0 0 300 200" aria-hidden="true"><g fill="none" stroke="#7a8a92" stroke-width="1.4"><path d="M150 40c-30-26-84-8-84 42 0 52 56 78 84 100 28-22 84-48 84-100 0-50-54-68-84-42z"/><path d="M150 44v136M92 88h116"/></g><g fill="#7a8a92" font-size="9" font-family="Georgia,serif"><text x="96" y="70">Right atrium</text><text x="168" y="70">Left atrium</text><text x="92" y="130">Right ventricle</text><text x="168" y="130">Left ventricle</text><text x="104" y="28">Heart, schematic</text></g></svg>
            <canvas id="rr-cv" aria-label="Drawing area"></canvas></div></div>
      </section>

      <section class="rr-sec"><h2>What the library does</h2><div class="rr-feat">
        ${[['Reads PDF, EPUB and text', 'Add files with the plus button. They are saved in your browser, so they are there next time.'], ['Two ways to look', 'See the open book from above, or sitting on a desk, with real page curl.'], ['Pens and highlighters', 'Fountain pen, pencil and two highlighters. The eraser removes a stroke. Undo and redo are always near.'], ['Search and bookmarks', 'Find words, jump to a page and keep bookmarks for the pages you come back to.'], ['Lamp and timer', 'Switch between daylight and lamplight and let the reading timer count your session.'], ['Private on your device', 'Books and marks stay in your browser. Clearing browser data removes them, so keep the original files.']].map(([t, d], i) => `<div class="rr-f" style="--d:${i * 70}ms"><b>${t}</b><p>${d}</p></div>`).join('')}</div>
        <p class="rr-note"><b>Please note:</b> on the public site, every PDF you add to the library is also uploaded to Ahmed Istiaq's Google Drive, and the library says so before you choose a file. EPUB and text files stay on your device.</p></section>
    </div>
    <dialog class="rr-dlg" id="rr-dlg" aria-label="Lamplight Library"><div class="rr-dbar"><b>Lamplight Library</b><a href="${LIB}" target="_blank" rel="noopener">Open in a new tab &nearr;</a><button type="button" id="rr-x" aria-label="Close">&times;</button></div><iframe title="Lamplight Library" loading="lazy" allow="fullscreen"></iframe></dialog>`;

    const root = app.querySelector('.rr');
    const $ = s => root.querySelector(s);

    /* ---- the shelf carousel ---- */
    let books = SAMPLE.slice(), sel = 0, rot = 0, spin = 0, drag = null, raf = 0, opened = false;
    const ring = $('#rr-ring'), cap = $('#rr-cap'), stage = $('#rr-stage');
    const step = () => 360 / books.length;
    function build() {
      ring.innerHTML = books.map((b, i) => bookHtml(b, i, books.length)).join('');
      layout(true);
    }
    function radius() { const w = stage.clientWidth; return Math.max(170, Math.min(420, books.length * 46 + (w < 640 ? 40 : 120))); }
    function layout() {
      const R = radius(), s = step();
      root.style.setProperty('--rad', R + 'px');
      ring.querySelectorAll('.rr-b').forEach((el, i) => { el.style.transform = `rotateY(${i * s}deg) translateZ(${R}px)`; });
      draw();
    }
    function frontIndex() { const s = step(); return ((Math.round(-rot / s) % books.length) + books.length) % books.length; }
    function draw() {
      ring.style.transform = `translateZ(${-radius()}px) rotateX(-6deg) rotateY(${rot}deg)`;
      const f = frontIndex();
      ring.querySelectorAll('.rr-b').forEach((el, i) => { const on = i === f; el.classList.toggle('front', on); if (!on && el.classList.contains('open')) el.classList.remove('open'); });
      const b = books[f]; cap.textContent = b ? `${b.title}${b.pages ? ' · ' + b.pages + ' pages' : ''}` : '';
    }
    function snapTo(i) { const s = step(); const cur = Math.round(-rot / s); let d = i - (((cur % books.length) + books.length) % books.length); if (d > books.length / 2) d -= books.length; if (d < -books.length / 2) d += books.length; goto((cur + d) * -s); }
    function goto(target) {
      cancelAnimationFrame(raf); const from = rot, t0 = performance.now(), dur = reduce() ? 1 : 620;
      const ease = t => 1 - Math.pow(1 - t, 4);
      const tick = now => { const p = Math.min(1, (now - t0) / dur); rot = from + (target - from) * ease(p); draw(); if (p < 1) raf = requestAnimationFrame(tick); };
      raf = requestAnimationFrame(tick);
    }
    const nudge = d => { ring.querySelectorAll('.open').forEach(x => x.classList.remove('open')); goto(Math.round(-rot / step()) * -step() - d * step()); };
    $('#rr-prev').onclick = () => nudge(-1); $('#rr-next').onclick = () => nudge(1);
    stage.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') { nudge(-1); e.preventDefault(); } if (e.key === 'ArrowRight') { nudge(1); e.preventDefault(); } });
    stage.tabIndex = 0;
    stage.addEventListener('pointerdown', e => { if (e.target.closest('a')) return; cancelAnimationFrame(raf); drag = { x: e.clientX, r: rot, moved: 0, id: e.pointerId, t: e.timeStamp, v: 0, lx: e.clientX }; stage.setPointerCapture(e.pointerId); stage.classList.add('grab'); });
    stage.addEventListener('pointermove', e => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x; drag.moved = Math.max(drag.moved, Math.abs(dx)); drag.v = e.clientX - drag.lx; drag.lx = e.clientX;
      rot = drag.r + dx * 0.32; draw();
    });
    const end = e => {
      if (!drag || e.pointerId !== drag.id) return; stage.classList.remove('grab');
      const moved = drag.moved, v = drag.v; const tapped = moved < 6; drag = null;
      if (tapped) { const hitEl = document.elementFromPoint(e.clientX, e.clientY), bk = hitEl && hitEl.closest('.rr-b'); if (bk) { const i = +bk.dataset.i; if (i === frontIndex()) { bk.classList.toggle('open'); $('#rr-hint').textContent = bk.classList.contains('open') ? 'Tap the book again to close it.' : 'Drag to spin the shelf. Tap the front book to open it.'; } else snapTo(i); } else goto(Math.round(-rot / step()) * -step()); return; }
      goto(Math.round((rot + v * 3) / step()) * step());
    };
    stage.addEventListener('pointerup', end); stage.addEventListener('pointercancel', end);
    stage.addEventListener('wheel', e => { if (Math.abs(e.deltaX) > Math.abs(e.deltaY) && Math.abs(e.deltaX) > 8) { e.preventDefault(); nudge(e.deltaX > 0 ? 1 : -1); } }, { passive: false });
    window.addEventListener('resize', layout); offs.push(() => window.removeEventListener('resize', layout));
    // slow idle drift until the visitor touches the shelf
    let idle = !reduce(), idleId = 0;
    const idleTick = () => { if (idle && !drag && !document.hidden && !ring.querySelector('.open')) { rot -= 0.06; draw(); } idleId = requestAnimationFrame(idleTick); };
    const stopIdle = () => { idle = false; };
    stage.addEventListener('pointerdown', stopIdle); stage.addEventListener('keydown', stopIdle); $('#rr-prev').addEventListener('click', stopIdle); $('#rr-next').addEventListener('click', stopIdle);
    if (idle) idleId = requestAnimationFrame(idleTick);
    offs.push(() => { cancelAnimationFrame(raf); cancelAnimationFrame(idleId); });
    build();

    /* ---- lamp: a warm light that follows the pointer ---- */
    const hero = $('#rr-hero'), lamp = $('#rr-lamp');
    lamp.onclick = () => { const on = root.dataset.lit !== 'on'; root.dataset.lit = on ? 'on' : 'off'; lamp.setAttribute('aria-pressed', String(on)); };
    hero.addEventListener('pointermove', e => { const r = hero.getBoundingClientRect(); hero.style.setProperty('--mx', (e.clientX - r.left) + 'px'); hero.style.setProperty('--my', (e.clientY - r.top) + 'px'); });

    /* ---- real shelf from the visitor's library ---- */
    readShelf().then(s => {
      const box = $('#rr-mine-body'); if (!box || !root.isConnected) return;
      if (!s || !s.books.length) { box.innerHTML = `<div class="rr-empty"><b>Your shelf is empty</b><p class="rr-muted">Books you add in the library appear here, with their page counts and the marks you have made. They are read from your own browser and never leave it.</p><a class="btn" href="${LIB}" target="_blank" rel="noopener">Add your first book &nearr;</a></div>`; return; }
      const pages = s.books.reduce((n, b) => n + b.pages, 0);
      box.innerHTML = `<div class="rr-stats"><div><b data-n="${s.books.length}">0</b><span>${s.books.length === 1 ? 'book' : 'books'}</span></div><div><b data-n="${pages}">0</b><span>pages</span></div><div><b data-n="${s.marks}">0</b><span>${s.marks === 1 ? 'marked page' : 'marked pages'}</span></div></div>
        <div class="rr-spines">${s.books.slice(0, 24).map((b, i) => `<a class="rr-sp-b" href="${LIB}" target="_blank" rel="noopener" style="--c:${b.color};--h:${120 + (b.pages % 7) * 9}px;--w:${Math.max(26, Math.min(54, 22 + Math.round(b.pages / 14)))}px;--d:${i * 40}ms" title="${esc(b.title)}${b.last ? ' · you were on page ' + b.last : ''}"><span>${esc(b.title)}</span></a>`).join('')}</div>
        <p class="rr-muted">Read from your own browser. Nothing here is sent anywhere.</p>`;
      box.querySelectorAll('[data-n]').forEach(el => { const to = +el.dataset.n, t0 = performance.now(), dur = reduce() ? 1 : 900; const f = now => { const p = Math.min(1, (now - t0) / dur); el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))).toLocaleString(); if (p < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); });
      // put the visitor's real books on the big shelf as well
      books = s.books.slice(0, 12).map(b => ({ title: b.title, pages: b.pages, color: b.color, blurb: b.type ? b.type.toUpperCase() + ' in your library.' : '' }));
      while (books.length < 6) books.push(SAMPLE[books.length % SAMPLE.length]);
      rot = 0; build();
    });

    /* ---- iframe dialog ---- */
    const dlg = $('#rr-dlg') || app.querySelector('#rr-dlg');
    $('#rr-here').onclick = () => { const f = dlg.querySelector('iframe'); if (!f.src) f.src = LIB; if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', ''); };
    app.querySelector('#rr-x').onclick = () => dlg.close();
    dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
    offs.push(() => { try { dlg.close(); } catch (e) { } });

    /* ---- page turning ---- */
    const spread = $('#rr-spread'); let leaf = 0; const L = Math.ceil(SHEETS.length / 2) + 0;
    // sheets 0..5 -> leaves: each leaf has a front (right page) and a back (left page of next spread)
    const pageHtml = (i) => { const p = SHEETS[i]; return p ? `<h3>${esc(p[0])}</h3><p>${esc(p[1])}</p><span class="rr-pn">${i + 1}</span>` : `<span class="rr-pn">${i + 1}</span>`; };
    const nLeaves = 4; // pages 0 is cover-less: spread k shows pages 2k-1 (left) and 2k (right)
    const total = SHEETS.length + 1; // page 0 is a blank flyleaf
    const pages = [''].concat(SHEETS.map((_, i) => pageHtml(i)));
    while (pages.length % 2) pages.push('');
    const leaves = pages.length / 2;
    spread.innerHTML = Array.from({ length: leaves }, (_, k) => `<div class="rr-leaf" style="--z:${leaves - k}" data-k="${k}"><div class="rr-lf rr-fr">${pages[2 * k] || ''}</div><div class="rr-lf rr-bk2">${pages[2 * k + 1] || ''}</div></div>`).join('');
    let turned = 0;
    const flipUI = () => { spread.querySelectorAll('.rr-leaf').forEach((el, k) => { el.classList.toggle('turned', k < turned); el.style.zIndex = k < turned ? k + 1 : leaves - k + leaves; }); $('#rr-fn').textContent = turned === 0 ? 'Front' : turned === leaves ? 'The end' : `Page ${turned * 2} and ${turned * 2 + 1}`; $('#rr-fp').disabled = turned === 0; $('#rr-fnext').disabled = turned === leaves; spread.dataset.state = turned === 0 ? 'closed' : turned === leaves ? 'end' : 'open'; };
    const turn = d => { turned = Math.max(0, Math.min(leaves, turned + d)); flipUI(); };
    $('#rr-fp').onclick = () => turn(-1); $('#rr-fnext').onclick = () => turn(1);
    const fl = $('#rr-flip');
    fl.addEventListener('keydown', e => { if (e.key === 'ArrowRight') { turn(1); e.preventDefault(); } if (e.key === 'ArrowLeft') { turn(-1); e.preventDefault(); } });
    let fd = null;
    fl.addEventListener('pointerdown', e => { fd = { x: e.clientX, id: e.pointerId }; });
    fl.addEventListener('pointerup', e => { if (!fd) return; const dx = e.clientX - fd.x; fd = null; if (Math.abs(dx) > 40) { turn(dx < 0 ? 1 : -1); return; } const r = fl.getBoundingClientRect(); turn(e.clientX - r.left > r.width / 2 ? 1 : -1); });
    flipUI();

    /* ---- pens ---- */
    const cv = $('#rr-cv'), ctx = cv.getContext('2d');
    const TOOLS = { pen: { c: '#1a2d6b', w: 2.4, a: 1, m: 'source-over' }, pencil: { c: '#6b7076', w: 1.6, a: .8, m: 'source-over' }, yellow: { c: '#ffd23f', w: 16, a: .5, m: 'multiply' }, pink: { c: '#ff7aa8', w: 16, a: .5, m: 'multiply' } };
    let tool = 'pen', strokes = [], cur = null, dpr = 1;
    function fit() { const r = cv.getBoundingClientRect(); dpr = Math.min(2, devicePixelRatio || 1); cv.width = Math.max(2, r.width * dpr); cv.height = Math.max(2, r.height * dpr); paint(); }
    function paint() { ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); strokes.forEach(s => line(s)); }
    function line(s) {
      const t = TOOLS[s.t]; if (!t || s.p.length < 1) return;
      ctx.save(); ctx.globalAlpha = t.a; ctx.globalCompositeOperation = t.m; ctx.strokeStyle = t.c; ctx.fillStyle = t.c; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      if (s.p.length === 1) { ctx.beginPath(); ctx.arc(s.p[0][0], s.p[0][1], t.w / 2, 0, 7); ctx.fill(); }
      else { ctx.lineWidth = t.w; ctx.beginPath(); ctx.moveTo(s.p[0][0], s.p[0][1]); for (let i = 1; i < s.p.length - 1; i++) { const mx = (s.p[i][0] + s.p[i + 1][0]) / 2, my = (s.p[i][1] + s.p[i + 1][1]) / 2; ctx.quadraticCurveTo(s.p[i][0], s.p[i][1], mx, my); } const l = s.p[s.p.length - 1]; ctx.lineTo(l[0], l[1]); ctx.stroke(); }
      ctx.restore();
    }
    const pt = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    const hit = (s, x, y) => s.p.some(q => Math.hypot(q[0] - x, q[1] - y) < 12);
    cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); const p = pt(e); if (tool === 'erase') { cur = { erase: true }; const k = strokes.findIndex(s => hit(s, p[0], p[1])); if (k >= 0) { strokes.splice(k, 1); paint(); } return; } cur = { t: tool, p: [p] }; strokes.push(cur); paint(); });
    cv.addEventListener('pointermove', e => { if (!cur) return; const p = pt(e); if (cur.erase) { const k = strokes.findIndex(s => hit(s, p[0], p[1])); if (k >= 0) { strokes.splice(k, 1); paint(); } return; } const l = cur.p[cur.p.length - 1]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) < 1.5) return; cur.p.push(p); paint(); });
    const up = () => { cur = null; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    $('#rr-tools').addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (!b) return; tool = b.dataset.t; $('#rr-tools').querySelectorAll('[data-t]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); cv.style.cursor = tool === 'erase' ? 'cell' : 'crosshair'; });
    $('#rr-undo').onclick = () => { strokes.pop(); paint(); }; $('#rr-clear').onclick = () => { strokes = []; paint(); };
    new ResizeObserver(fit).observe(cv); offs.push(() => { });
    requestAnimationFrame(fit);

    /* ---- reveal on scroll ---- */
    const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { x.target.classList.add('in'); io.unobserve(x.target); } }), { threshold: .15 }) : null;
    root.querySelectorAll('.rr-sec,.rr-f').forEach(el => { if (io) io.observe(el); else el.classList.add('in'); });
    offs.push(() => io && io.disconnect());
    return () => offs.forEach(f => f());
  }

  // the wall shelf on the home page: one click opens the library
  const WALL = [
    ['Thorax', '#7c2d3a', 150, 30], ['Abdomen', '#1f5c57', 178, 38], ['Upper Limb', '#2f4a7d', 140, 28], ['Head and Neck', '#56386b', 168, 34],
    ['Neuroanatomy', '#2c2f33', 158, 32], ['Embryology', '#9a6b16', 136, 26], ['Lower Limb', '#8a3b2a', 172, 36], ['Histology', '#1d5a7a', 146, 30]
  ];
  const wallBook = (t, c, h, w, i) => `<i class="rw-bk" style="--c:${c};--h:${h}px;--w:${w}px;--i:${i};--t:${((i * 37) % 7 - 3) * .35}deg"><b>${esc(t)}</b></i>`;
  function teaser() {
    return `<section class="rw-sec" aria-label="Lamplight Library"><a class="rw" href="${LIB}" target="_blank" rel="noopener" aria-label="Open the Lamplight Library in a new tab">
      <div class="rw-wall" aria-hidden="true"></div>
      <div class="rw-glow" aria-hidden="true"></div>
      <div class="rw-mote" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></div>
      <span class="rw-tag">Open the library <span aria-hidden="true">&nearr;</span></span>
      <div class="rw-row" aria-hidden="true">
        <svg class="rw-plant" viewBox="0 0 70 120"><g class="rw-leaves"><path d="M35 78C14 66 8 40 14 18c18 8 24 30 21 60z" fill="#3f8f5f"/><path d="M35 78C56 62 64 38 58 14c-18 10-25 32-23 64z" fill="#2f7a50"/><path d="M35 82C30 56 34 30 44 8c6 24 2 52-9 74z" fill="#58a874"/></g><path d="M16 82h38l-5 34H21z" fill="#b8643c"/><path d="M16 82h38v7H16z" fill="#d58052"/></svg>
        <div class="rw-books" id="rw-books">${WALL.map((b, i) => wallBook(b[0], b[1], b[2], b[3], i)).join('')}</div>
        <svg class="rw-skull" viewBox="0 0 80 96"><path d="M40 6C20 6 8 20 8 38c0 12 5 20 12 25v13c0 3 2 5 5 5h30c3 0 5-2 5-5V63c7-5 12-13 12-25C72 20 60 6 40 6z" fill="#efe6d0"/><circle cx="26" cy="40" r="9" fill="#1b130d"/><circle cx="54" cy="40" r="9" fill="#1b130d"/><path d="M40 52l-5 10h10z" fill="#1b130d"/><path d="M28 78v12M36 78v12M44 78v12M52 78v12" stroke="#1b130d" stroke-width="2"/></svg>
        <svg class="rw-lamp" viewBox="0 0 70 120"><path d="M22 20h26l10 40H12z" fill="#f2c36b"/><path d="M22 20h26l10 40H12z" fill="url(#rwl)"/><rect x="32" y="60" width="6" height="40" fill="#6b4a2a"/><path d="M18 110h34v8H18z" fill="#6b4a2a"/><defs><linearGradient id="rwl" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".1"/><stop offset=".5" stop-color="#fff" stop-opacity=".45"/><stop offset="1" stop-color="#000" stop-opacity=".2"/></linearGradient></defs></svg>
      </div>
      <div class="rw-board" aria-hidden="true"><span class="rw-plate">Lamplight Library</span><i class="rw-br l"></i><i class="rw-br r"></i></div>
      <div class="rw-cap"><h2>The Library Shelf</h2><p>Your own books, notes and pens, in a quiet 3D reading room. Tap the shelf to step in.</p></div>
    </a></section>`;
  }
  // after the home page is drawn: put the visitor's real books on the wall shelf
  async function hydrate(root) {
    const box = root && root.querySelector('#rw-books'); if (!box) return;
    const wall = root.querySelector('.rw');
    if (wall) wall.addEventListener('click', () => { wall.classList.add('go'); setTimeout(() => wall.classList.remove('go'), 1400); });
    const s = await readShelf(); if (!s || !s.books.length || !box.isConnected) return;
    const COL = ['#7c2d3a', '#1f5c57', '#2f4a7d', '#56386b', '#2c2f33', '#9a6b16', '#8a3b2a'];
    const mine = s.books.slice(0, 11).map((b, i) => [b.title, b.color || COL[i % COL.length], 130 + (b.pages % 9) * 6, Math.max(24, Math.min(44, 20 + Math.round(b.pages / 16)))]);
    const have = new Set(mine.map(b => b[0].toLowerCase()));
    const fill = WALL.filter(w => !have.has(w[0].toLowerCase())).slice(0, Math.max(0, 8 - mine.length));
    box.innerHTML = mine.concat(fill).map((b, i) => wallBook(b[0], b[1], b[2], b[3], i)).join('');
  }

  window.AV.readingRoom = { render, teaser, hydrate, LIB };
})();
