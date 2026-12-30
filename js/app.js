// Router and public screens.
(function () {
  const { esc, icon, color, time, thumb, thumbSrc, card, toast, REGIONS, local, atlas, study } = window.AV;
  const app = document.getElementById('app');
  let store, data = { categories: [], videos: [] }, renderId = 0, cleanup = [], livePlayer = null;

  const published = () => data.videos.filter(v => v.is_published);
  const catOf = v => data.categories.find(c => c.id === v.category_id);
  const byOrder = (a, b) => a.display_order - b.display_order || a.created_at.localeCompare(b.created_at);
  const byRecent = (a, b) => b.created_at.localeCompare(a.created_at);
  const sorters = { order: byOrder, recent: byRecent, az: (a, b) => a.title.localeCompare(b.title), watched: (a, b) => b.views - a.views || byRecent(a, b) };
  const sortNames = { order: 'Curated order', recent: 'Recently Added', az: 'A–Z', watched: 'Most Watched' };
  const progress = () => local.get('av_progress', {});
  const saved = () => local.get('av_bookmarks', []);
  const cards = list => { const p = progress(); return list.map(v => card(v, catOf(v), p[v.id])).join(''); };
  const grid = (list, empty) => (list.length ? `<div class="grid">${cards(list)}</div>` : `<p class="empty">${empty}</p>`);
  const row = (title, list, link) => (list.length ? `<section><div class="row between"><h2>${title}</h2>${link || ''}</div><div class="rail-wrap"><button type="button" class="rail-btn prev" aria-label="Scroll left" hidden>${icon('back')}</button><div class="rail">${cards(list)}</div><button type="button" class="rail-btn next" aria-label="Scroll right" hidden>${icon('arrow')}</button></div></section>` : '');

  const AREA139 = 'https://ahmed-istiaq.github.io/area139/';
  const ext = h => (h.startsWith('http') ? ' target="_blank" rel="noopener"' : '');

  function header(route) {
    const isAdm = !!(window.AV.auth && window.AV.auth.state && window.AV.auth.state.admin);
    const count = n => `${n} ${n === 1 ? 'video' : 'videos'}`;
    const links = [['#/', 'Home', 'home', 'Start here'], ...data.categories.map(c => ['#/category/' + encodeURIComponent(c.slug), c.name, c.icon || 'scalpel', count(published().filter(v => v.category_id === c.id).length)]), ['#/library', 'Anatomy Library', 'layers', count(published().length)], ['#/manuals', 'Manuals', 'book', 'Guides and PDFs'], ['#/reading-room', 'Reading Room', 'book', '3D shelf and reader'], ['#/saved', 'Saved', 'bookmark', `${saved().length} on this device`], [AREA139, 'Ahmed’s MedJournal', 'book', 'MBBS handwritten notes']];
    const foot = document.getElementById('footer');
    if (foot) foot.innerHTML = `<div class="foot-card">
      <div class="foot-top">
        <div class="foot-brand"><a class="logo" href="#/" aria-label="Anatomy Album, home"><i class="mark" role="img" aria-hidden="true"></i><b class="word" aria-hidden="true"><span>Anatomy</span><span>Album</span></b></a>
          <p>Visceral anatomy and cadaver dissection, in video and interactive 3D.</p>
          <a class="assoc" href="${AREA139}" target="_blank" rel="noopener" aria-label="Anatomy Album is part of Ahmed’s MedJournal. Open Ahmed’s MedJournal"><span class="assoc-dot" aria-hidden="true"></span><span>A project of <b>Ahmed’s MedJournal</b></span><span aria-hidden="true">&nearr;</span></a></div>
        <nav class="foot-col" aria-label="Footer: explore"><h4>Explore</h4>${links.filter(l => !l[0].startsWith('#/saved')).map(([h, n]) => `<a href="${esc(h)}"${ext(h)}>${esc(n)}${h.startsWith('http') ? ' <span aria-hidden="true">&nearr;</span>' : ''}</a>`).join('')}</nav>
        <nav class="foot-col" aria-label="Footer: your space"><h4>Your space</h4><a href="#/saved">Saved videos</a>${isAdm ? '<a href="#/admin">Admin panel</a>' : ''}<button type="button" class="foot-top-btn" onclick="window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})">Back to top <span aria-hidden="true">&uarr;</span></button></nav>
      </div>
      <div class="foot-bottom">
        <p>For education only, not for diagnosis.</p>
        <details class="foot-credits"><summary>Credits and licenses</summary>
          <div><p><b>Basic 3D model</b> <a href="https://github.com/MervinR07/open-anatomy-3d" target="_blank" rel="noopener">open-anatomy-3d</a>, adapted from BodyParts3D &copy; DBCLS, HuBMAP Human Reference Atlas and MakeHuman. <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a> &middot; <a href="models/ATTRIBUTION.md" target="_blank">Details</a></p>
          <p><b>Detailed 3D model</b> <a href="https://github.com/ashemag/human-atlas" target="_blank" rel="noopener">Human Atlas</a> by ashemag (<a href="licenses/human-atlas-LICENSE" target="_blank">MIT license</a>). BodyParts3D, &copy; The Database Center for Life Science, licensed under CC Attribution 4.0 International. <a href="human-atlas/ATTRIBUTION.md" target="_blank">Details</a></p></div>
        </details>
      </div>
    </div>`;
    const el = document.getElementById('header');
    el.innerHTML = `<div class="wrap bar-top"><a class="logo" href="#/" aria-label="Anatomy Album by Ahmed Istiaq, home"><i class="mark" role="img" aria-hidden="true"></i><b class="word" aria-hidden="true"><span>Anatomy</span><span>Album</span></b></a>
      <nav id="nav">${links.map(([h, n, ic, sub], i) => `<a href="${esc(h)}"${ext(h)} style="--n:${i}" class="${h === route || (h === '#/manuals' && route.startsWith('#/manual/')) ? 'on' : ''}${h.startsWith('http') ? ' nav-ext' : ''}"><i>${icon(ic)}</i><span class="t"><b>${esc(n)}</b><small>${esc(sub)}</small></span></a>`).join('')}<a class="nav-install" data-install style="--n:${links.length}" href="#"><i>${icon('download')}</i><span class="t"><b>Install app</b><small>Works offline</small></span></a>${window.AV.access.navHtml(links.length)}${isAdm ? `<a class="nav-admin" style="--n:${links.length + 2}" href="#/admin">${route.startsWith('#/admin') ? 'Open admin panel' : 'Admin panel'}</a>` : ''}</nav>
      <div class="tools"><button class="quick" id="quick" aria-label="Quick search">${icon('search')}<span>Search</span><kbd>Ctrl K</kbd></button>
      <button class="round" id="theme" aria-label="Switch light or dark theme">${icon('sun')}</button><button type="button" class="install-btn" data-install aria-label="Install Anatomy Album as an app">${icon('download')}<span>Install</span></button>${window.AV.access.chipHtml()}${window.AV.auth.chipHtml()}${isAdm ? `<a href="#/admin" class="pill">${route.startsWith('#/admin') ? 'Admin' : 'Admin panel'}</a>` : ''}
      <button class="round menu" aria-label="Menu" aria-expanded="false" aria-controls="nav"><span class="burger" aria-hidden="true"><i></i><i></i><i></i></span><svg class="menu-x" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div></div>`;
    const menu = el.querySelector('.menu');
    const setOpen = on => { el.classList.toggle('open', on); document.documentElement.classList.toggle('menu-open', on); menu.setAttribute('aria-expanded', String(on)); };
    menu.onclick = () => setOpen(!el.classList.contains('open'));
    el.onclick = e => { if (e.target === el || e.target.closest('#nav a')) setOpen(false); };
    el.onkeydown = e => { if (e.key === 'Escape') { setOpen(false); menu.focus(); } };
    el.classList.remove('open'); document.documentElement.classList.remove('menu-open');
    // Desktop: a glass highlight that glides to the hovered link and rests on the current page.
    const wrap = el.querySelector('.wrap'), nav = el.querySelector('#nav'), ind = document.createElement('span');
    ind.className = 'nav-ind'; ind.setAttribute('aria-hidden', 'true'); wrap.append(ind);
    const place = a => {
      if (!a || innerWidth < 1241) { ind.style.opacity = '0'; return; }
      const w = wrap.getBoundingClientRect(), r = a.getBoundingClientRect();
      ind.style.cssText = `opacity:1;width:${r.width}px;height:${r.height}px;transform:translate(${r.left - w.left}px,${r.top - w.top}px)`;
    };
    const rest = () => place(nav.querySelector('a.on'));
    nav.addEventListener('pointerover', e => { const l = e.target.closest('a'); if (l && !l.classList.contains('nav-admin')) place(l); });
    nav.addEventListener('pointerleave', rest);
    nav.addEventListener('focusin', e => { const l = e.target.closest('a'); if (l) place(l); });
    nav.addEventListener('focusout', rest);
    window._navRest = rest;
    if (!window._navRestBound) { window._navRestBound = true; addEventListener('resize', () => window._navRest && window._navRest()); }
    ind.style.transition = 'none'; requestAnimationFrame(() => { rest(); requestAnimationFrame(() => { ind.style.transition = ''; }); });
    document.fonts && document.fonts.ready.then(rest);
    el.querySelector('#quick').onclick = openSearch;
    el.querySelector('#theme').onclick = () => {
      const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
      document.documentElement.dataset.theme = next;
      try { localStorage.setItem('av_theme', next); } catch {}
    };
  }

  const openSearch = () => study.palette(() => [
    ...published().map(v => ({ label: v.title, kind: v.region, text: [v.title, v.region, v.subcategory, (v.structures || []).join(' '), catOf(v)?.name].join(' '), href: '#/video/' + encodeURIComponent(v.id) })),
    ...REGIONS.map(r => ({ label: r, kind: 'Region', text: r, href: '#/library?region=' + encodeURIComponent(r) })),
    ...data.categories.map(c => ({ label: c.name, kind: 'Collection', text: c.name, href: '#/category/' + encodeURIComponent(c.slug) })),
    { label: 'Saved videos', kind: 'Page', text: 'saved bookmarks', href: '#/saved' }
  ]);

  function home() {
    const list = published();
    const done = study.studied();
    const stats = Object.fromEntries(REGIONS.map(r => {
      const inRegion = list.filter(v => v.region === r);
      return [r, { total: inRegion.length, studied: inRegion.filter(v => done.includes(v.id)).length }];
    }));
    const hero = list.filter(v => v.is_featured).sort(byOrder)[0] || [...list].sort(byRecent)[0];
    const feats = (list.filter(v => v.is_featured).sort(byOrder).concat([...list].sort(byRecent))).filter((v, i, a) => a.indexOf(v) === i).slice(0, 5);
    const prog = progress();
    const find = id => list.find(v => v.id === id);
    const history = Object.entries(prog).sort((a, b) => b[1].at - a[1].at);
    const continuing = history.filter(([, p]) => p.t > 5 && p.d && p.t / p.d < 0.95).map(([id]) => find(id)).filter(Boolean).slice(0, 10);
    const watched = history.map(([id]) => find(id)).filter(Boolean).slice(0, 10);
    const total = list.filter(v => done.includes(v.id)).length;
    app.innerHTML = `<section class="hero">
        <div class="hero-copy"><h1><span>Explore Human Anatomy.</span><span>Beyond the Textbook.</span></h1>
          <p>An immersive visual library of visceral anatomy demonstrations and real cadaver dissections.</p>
          <div class="row">${hero ? `<a class="btn" href="#/video/${encodeURIComponent(hero.id)}">${icon('play', true)} Watch now</a><button class="btn ghost" id="random">${icon('shuffle')} Surprise me</button>` : ''}<a class="btn ghost" href="#/library">Browse library</a></div>
          <div class="readout" id="region-info" aria-live="polite"><b>Pick a region on the body</b><span>${list.length} ${list.length === 1 ? 'video' : 'videos'} in the library, ${total} studied by you</span></div>
        </div>${atlas.markup()}</section>
      ${window.AV.access.bannerHtml()}${window.AV.push ? window.AV.push.cardHtml() : ''}
      <section><h2>Your study map</h2><div class="regions">${REGIONS.map(r => {
        const { total: n, studied: k } = stats[r];
        return `<a href="#/library?region=${encodeURIComponent(r)}" data-hot-card="${r}"><span class="ring" style="--p:${n ? Math.round(k / n * 100) : 0}"><b>${k}/${n}</b></span><span>${r}</span></a>`;
      }).join('')}</div></section>
      <section class="field" id="home-manual" hidden></section>
      ${list.length ? '' : '<p class="empty">No videos have been published yet.</p>'}
      ${featured(feats)}
      ${quickLinks(list)}
      ${row('Continue watching', continuing)}
      <section><h2>Collections</h2><div class="bento">${data.categories.map(c => `<a class="collection" style="--accent:${color(c.accent)}" href="#/category/${encodeURIComponent(c.slug)}">
        <i>${icon(c.icon)}</i><h3>${esc(c.name)}</h3><p>${esc(c.description)}</p><span class="badge">${list.filter(v => v.category_id === c.id).length} videos</span></a>`).join('')}</div></section>
      ${row('Recently added', [...list].sort(byRecent).slice(0, 10), '<a href="#/library">View all</a>')}
      ${row('Most watched', [...list].filter(v => v.views > 0).sort(sorters.watched).slice(0, 10))}
      ${row('Recently watched', watched)}
      ${REGIONS.map(r => row(r, list.filter(v => v.region === r).sort(byOrder), `<a href="#/library?region=${encodeURIComponent(r)}">View all</a>`)).join('')}
      ${window.AV.readingRoom ? window.AV.readingRoom.teaser() : ''}
      <section class="a139" aria-labelledby="a139-t">
        <div class="a139-head"><span class="a139-pill"><i></i>Two sites, one study library</span>
          <h2 id="a139-t">Notes to read. Anatomy to see.</h2>
          <p>Anatomy Album is part of Ahmed’s MedJournal, Ahmed Istiaq's free MBBS study library. Read the handwritten notes there, then watch the dissection and explore the 3D body here.</p></div>
        <div class="a139-pair">
          <a class="a139-card" href="${AREA139}" target="_blank" rel="noopener" aria-label="Open Ahmed’s MedJournal">
            <div class="a139-art na"><svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><g class="na-sheet na-s3"><rect x="92" y="26" width="116" height="112" rx="8" fill="#fff" opacity=".18"/></g><g class="na-sheet na-s2"><rect x="92" y="22" width="116" height="112" rx="8" fill="#fff" opacity=".3"/></g><g class="na-top"><rect x="92" y="18" width="116" height="112" rx="8" fill="#fff"/><g stroke="#9db4c0" stroke-width="1.6" stroke-linecap="round" fill="none"><path class="na-l" style="--i:0" pathLength="1" d="M104 56h92"/><path class="na-l" style="--i:1" pathLength="1" d="M104 70h92"/><path class="na-l" style="--i:2" pathLength="1" d="M104 84h92"/><path class="na-l" style="--i:3" pathLength="1" d="M104 98h60"/></g><path class="na-pen" pathLength="1" d="M104 40c8-10 14 8 22-2s12 6 20-2 10 4 18-1" fill="none" stroke="#e0484f" stroke-width="2.4" stroke-linecap="round"/><g class="na-tick"><circle cx="186" cy="110" r="9" fill="#2dd4bf"/><path d="M181.5 110l3.2 3.2 6-6.4" fill="none" stroke="#04121c" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g></g></svg></div>
            <div class="a139-in">
              <div class="a139-brand"><b><span class="mjw" role="img" aria-label="Ahmed’s MedJournal"></span></b><small>Free MBBS study library</small></div>
              <ul class="a139-tags"><li>Handwritten notes</li><li>Books</li><li>Question banks</li></ul>
              <span class="a139-go">Open Ahmed’s MedJournal <span aria-hidden="true">&nearr;</span></span>
            </div>
          </a>
          <div class="a139-bridge" aria-hidden="true"><span class="a139-node"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3A4 4 0 0 0 11 18.7l1-1"/></svg></span></div>
          <div class="a139-card here">
            <div class="a139-art va"><svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><rect x="70" y="20" width="160" height="104" rx="12" fill="#07121c" stroke="#52e0f0" stroke-opacity=".6"/><g class="va-orb" fill="none" stroke="#52e0f0" stroke-opacity=".4"><ellipse cx="150" cy="68" rx="46" ry="18"/><ellipse cx="150" cy="68" rx="46" ry="18" transform="rotate(60 150 68)"/><ellipse cx="150" cy="68" rx="46" ry="18" transform="rotate(120 150 68)"/></g><circle class="va-ring" cx="150" cy="68" r="19" fill="none" stroke="#52e0f0"/><circle class="va-btn" cx="150" cy="68" r="19" fill="#52e0f0"/><path d="M144 58l16 10-16 10z" fill="#04222a"/><rect x="84" y="108" width="132" height="4" rx="2" fill="#52e0f0" opacity=".25"/><rect class="va-bar" x="84" y="108" width="132" height="4" rx="2" fill="#52e0f0"/><circle class="va-dot" cx="84" cy="110" r="4" fill="#fff"/></svg></div>
            <div class="a139-in">
              <div class="a139-brand"><b>Anatomy Album</b><small>Dissection videos and 3D anatomy</small></div>
              <ul class="a139-tags"><li>Dissection videos</li><li>3D body</li><li>VisceraX guide</li></ul>
              <span class="a139-you"><i></i>You are here</span>
            </div>
          </div>
        </div>
        <p class="a139-tg">New notes and updates: <a href="https://t.me/medinote_139" target="_blank" rel="noopener">join Ahmed’s MedJournal on Telegram</a></p>
      </section>`;
    window.AV.manuals.feature(app.querySelector('#home-manual'));
    if (window.AV.readingRoom) window.AV.readingRoom.hydrate(app);
    bindFeatured(app);
    if (window.AV.push) window.AV.push.bindCard(app);
    bindRails(app);
    atlas.bind(app, stats, list);
    const random = app.querySelector('#random');
    if (random) random.onclick = () => {
      const fresh = list.filter(v => !done.includes(v.id));
      const pool = fresh.length ? fresh : list;
      location.hash = '#/video/' + encodeURIComponent(pool[Math.floor(Math.random() * pool.length)].id);
    };
  }

  // Home: a rotating showcase of featured videos, and quick links into the library.
  function featured(list) {
    if (!list.length) return '';
    const slides = list.map((v, i) => { const c = catOf(v), src = thumbSrc(v);
      return `<a class="feat-slide${i ? '' : ' on'}" href="#/video/${encodeURIComponent(v.id)}" style="--accent:${color(c?.accent)}" ${i ? 'tabindex="-1" aria-hidden="true"' : ''}>
        ${src ? `<img src="${esc(src)}" alt="" ${i ? 'loading="lazy"' : ''}>` : ''}
        <span class="feat-copy"><span class="badge">${esc(c?.name || '')}</span><b class="feat-title">${esc(v.title)}</b>
          ${v.description && !/^Sample entry/.test(v.description) ? `<span class="feat-desc">${esc(v.description)}</span>` : ''}
          <span class="feat-meta">${esc(v.region)}${v.duration_seconds ? ' &middot; ' + time(v.duration_seconds) : ''}</span>
          <span class="btn feat-go">${icon('play', true)} Watch now</span></span></a>`; }).join('');
    return `<section class="feat" aria-roledescription="carousel" aria-label="Featured videos"><div class="feat-track">${slides}</div>
      ${list.length > 1 ? `<div class="feat-dots" role="tablist" aria-label="Choose a featured video">${list.map((v, i) => `<button type="button" role="tab" aria-selected="${i === 0}" aria-label="Show ${esc(v.title)}" data-i="${i}"></button>`).join('')}</div>` : ''}</section>`;
  }
  function bindFeatured(root) {
    const box = root.querySelector('.feat'); if (!box) return;
    const slides = [...box.querySelectorAll('.feat-slide')], dots = [...box.querySelectorAll('.feat-dots button')];
    if (slides.length < 2) return;
    let at = 0, timer, hold = false;
    const show = n => {
      at = (n + slides.length) % slides.length;
      slides.forEach((s, i) => { s.classList.toggle('on', i === at); s.tabIndex = i === at ? 0 : -1; s.setAttribute('aria-hidden', i === at ? 'false' : 'true'); });
      dots.forEach((d, i) => d.setAttribute('aria-selected', i === at));
    };
    const start = () => { clearInterval(timer); if (!matchMedia('(prefers-reduced-motion: reduce)').matches) timer = setInterval(() => { if (!hold && !document.hidden) show(at + 1); }, 7000); };
    dots.forEach(d => d.onclick = () => { show(Number(d.dataset.i)); start(); });
    box.addEventListener('pointerenter', () => { hold = true; }); box.addEventListener('pointerleave', () => { hold = false; });
    box.addEventListener('focusin', () => { hold = true; }); box.addEventListener('focusout', () => { hold = false; });
    let x0 = null;
    box.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
    box.addEventListener('touchend', e => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 50) { show(at + (dx < 0 ? 1 : -1)); start(); } }, { passive: true });
    start(); cleanup.push(() => clearInterval(timer));
  }
  function quickLinks(list) {
    if (!list.length) return '';
    const n = f => list.filter(f).length;
    const cats = data.categories.map(c => [`#/category/${encodeURIComponent(c.slug)}`, c.name, n(v => v.category_id === c.id)]);
    const regs = REGIONS.map(r => [`#/library?region=${encodeURIComponent(r)}`, r, n(v => v.region === r)]).filter(x => x[2]);
    return `<nav class="quick-links" aria-label="Browse videos"><a class="chip all" href="#/library">All videos <em>${list.length}</em></a>${cats.concat(regs).map(([h, t, c]) => `<a class="chip" href="${h}">${esc(t)} <em>${c}</em></a>`).join('')}</nav>`;
  }
  // Arrow buttons on every row of videos (hidden on touch screens and when the row fits).
  function bindRails(root) {
    root.querySelectorAll('.rail-wrap').forEach(w => {
      const r = w.querySelector('.rail'), pv = w.querySelector('.prev'), nx = w.querySelector('.next');
      const upd = () => { pv.hidden = r.scrollLeft < 8; nx.hidden = r.scrollLeft + r.clientWidth > r.scrollWidth - 8; };
      pv.onclick = () => r.scrollBy({ left: -r.clientWidth * .85, behavior: 'smooth' });
      nx.onclick = () => r.scrollBy({ left: r.clientWidth * .85, behavior: 'smooth' });
      r.addEventListener('scroll', upd, { passive: true }); upd(); setTimeout(upd, 400);
    });
  }

  // One browser for category, library and search: text, category, region and sort, all kept in the URL.
  function browse(view, params, category) {
    const isSearch = view === 'search';
    const state = { q: params.get('q') || '', region: params.get('region') || '', cat: category?.id || params.get('cat') || '', sort: params.get('sort') || (isSearch ? 'recent' : 'order') };
    if (!sorters[state.sort]) state.sort = 'recent';
    const mode = local.get('av_view', 'grid') === 'list' ? 'list' : 'grid';
    state.view = mode;
    const done = study.studied();
    const mine = published().filter(v => !category || v.category_id === category.id);
    app.innerHTML = `<section class="lib-head" style="--accent:${color(category?.accent)}">
        <div><h1>${esc(category?.name || (isSearch ? 'Search' : 'Anatomy Library'))}</h1>
          <p>${category ? esc(category.description) : 'Dissection videos and viscera demonstrations. Pick a collection and a region, or just search.'}</p>
          <span class="lib-sub">${mine.length} ${mine.length === 1 ? 'video' : 'videos'} &middot; ${mine.filter(v => done.includes(v.id)).length} studied by you</span></div>
        <label class="lib-search">${icon('search')}<input id="q" type="search" value="${esc(state.q)}" placeholder="Search a title, structure or region" aria-label="Search videos" autocomplete="off"><button type="button" class="lib-x" id="qx" aria-label="Clear search" hidden>&times;</button></label>
      </section>
      <div class="lib-bar">
        ${category ? '' : `<div class="chips lib-cats" id="cats" aria-label="Collections">${[['', 'All videos'], ...data.categories.map(c => [c.id, c.name])].map(([id, n]) => `<button type="button" class="chip" data-cat="${esc(id)}">${esc(n)} <em></em></button>`).join('')}</div>`}
        <div class="chips lib-regions" id="regions" aria-label="Regions">${['', ...REGIONS].map(r => `<button type="button" class="chip" data-region="${r}">${r || 'All regions'} <em></em></button>`).join('')}</div>
        <div class="lib-tools"><span id="count" aria-live="polite"></span>
          <button type="button" class="lib-clear" id="clear" hidden>Clear filters</button>
          <label class="inline">Sort <select id="sort">${Object.entries(sortNames).map(([k, n]) => `<option value="${k}" ${k === state.sort ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
          <div class="lib-view" role="group" aria-label="Layout"><button type="button" data-view="grid" aria-label="Grid view" aria-pressed="${mode === 'grid'}">${icon('grid')}</button><button type="button" data-view="list" aria-label="List view" aria-pressed="${mode === 'list'}">${icon('list')}</button></div></div>
      </div><div id="results"></div>`;
    const match = (v, words) => { const text = [v.title, v.region, v.subcategory, v.description, (v.structures || []).join(' '), catOf(v)?.name].join(' ').toLowerCase(); return words.every(w => text.includes(w)); };
    const draw = () => {
      const words = state.q.toLowerCase().split(/\s+/).filter(Boolean);
      const base = published().filter(v => match(v, words));
      const list = base.filter(v => (!state.cat || v.category_id === state.cat) && (!state.region || v.region === state.region)).sort(sorters[state.sort]);
      app.querySelector('#count').textContent = `${list.length} ${list.length === 1 ? 'video' : 'videos'}`;
      const res = app.querySelector('#results');
      res.innerHTML = list.length ? `<div class="grid${state.view === 'list' ? ' list' : ''}">${cards(list)}</div>` : '<div class="empty lib-empty"><b>No videos match</b><span>Try a different word, or clear the filters.</span><button type="button" class="btn ghost" id="clear2">Clear filters</button></div>';
      const c2 = res.querySelector('#clear2'); if (c2) c2.onclick = reset;
      app.querySelectorAll('[data-region]').forEach(b => { b.setAttribute('aria-pressed', b.dataset.region === state.region); b.querySelector('em').textContent = base.filter(v => (!state.cat || v.category_id === state.cat) && (!b.dataset.region || v.region === b.dataset.region)).length; });
      app.querySelectorAll('[data-cat]').forEach(b => { b.setAttribute('aria-pressed', b.dataset.cat === state.cat); b.querySelector('em').textContent = base.filter(v => (!b.dataset.cat || v.category_id === b.dataset.cat) && (!state.region || v.region === state.region)).length; });
      app.querySelectorAll('[data-view]').forEach(b => b.setAttribute('aria-pressed', b.dataset.view === state.view));
      app.querySelector('#qx').hidden = !state.q;
      app.querySelector('#clear').hidden = !(state.q || state.region || (state.cat && !category));
    };
    const reset = () => { state.q = ''; state.region = ''; if (!category) state.cat = ''; app.querySelector('#q').value = ''; sync(); };
    const sync = () => {
      const p = new URLSearchParams();
      for (const k of ['q', 'region', 'sort']) if (state[k]) p.set(k, state[k]);
      if (state.cat && !category) p.set('cat', state.cat);
      history.replaceState(null, '', location.hash.split('?')[0] + '?' + p);
      draw();
    };
    app.querySelector('#q').oninput = e => { state.q = e.target.value; sync(); };
    app.querySelector('#qx').onclick = () => { state.q = ''; app.querySelector('#q').value = ''; sync(); app.querySelector('#q').focus(); };
    app.querySelector('#clear').onclick = reset;
    app.querySelectorAll('[data-view]').forEach(b => b.onclick = () => { state.view = b.dataset.view; local.set('av_view', state.view); draw(); });
    app.querySelector('#sort').onchange = e => { state.sort = e.target.value; sync(); };
    app.querySelectorAll('[data-region]').forEach(b => b.onclick = () => { state.region = b.dataset.region; sync(); });
    app.querySelectorAll('[data-cat]').forEach(b => b.onclick = () => { state.cat = b.dataset.cat; sync(); });
    draw();
    if (isSearch) app.querySelector('#q').focus();
  }

  let ytPromise;
  function youtubeApi() {
    if (window.YT?.Player) return Promise.resolve();
    return ytPromise ||= new Promise((resolve, reject) => {
      const s = document.createElement('script');
      const fail = () => { ytPromise = null; s.remove(); reject(new Error('YouTube did not load')); };
      const timer = setTimeout(fail, 12000);
      window.onYouTubeIframeAPIReady = () => { clearTimeout(timer); resolve(); };
      s.src = 'https://www.youtube.com/iframe_api';
      s.onerror = () => { clearTimeout(timer); fail(); };
      document.head.append(s);
    });
  }

  function playerMarkup(v, cat) {
    const r = progress()[v.id], resume = r && r.t > 5 && r.d && r.t / r.d < 0.95 ? time(r.t) : '';
    const src = thumbSrc(v);
    return `<div class="vp" id="player-box" data-state="idle" style="--accent:${color(cat?.accent)}">
      <div class="screen"><div id="yt"></div></div>
      <div class="poster" role="button" tabindex="0" aria-label="Play video"><div class="pcw">${src ? `<img src="${esc(src)}" alt="">` : ''}<span class="orb">${icon('play', true)}</span>${resume ? `<span class="resume">Resume at ${resume}</span>` : ''}</div></div>
      <button class="shield" tabindex="-1" aria-label="Play or pause"></button>
      <span class="burst" aria-hidden="true"></span><span class="spin" aria-hidden="true"></span>
      <a class="sug" hidden><span class="sug-pic"></span><span class="sug-txt"><small></small><b></b></span><span class="sug-go">Watch</span><button type="button" class="sug-x" aria-label="Close suggestion">&times;</button></a>
      <div class="top"><span class="badge">${esc(cat?.name)}</span><b>${esc(v.title)}</b></div>
      <div class="end" hidden><button class="btn" data-a="replay">${icon('replay')} Replay</button><a class="btn ghost" data-next hidden>Next video ${icon('arrow')}</a></div>
      <div class="dock" hidden>
        <div class="track" role="slider" tabindex="0" aria-label="Seek" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><span class="buf"></span><span class="fill"></span><span class="marks"></span><span class="knob"></span><span class="tip">0:00</span></div>
        <div class="btns">
          <button class="main" data-a="play" aria-label="Play">${icon('play', true)}</button>
          <button data-a="back" aria-label="Back 10 seconds">${icon('rewind')}</button><button data-a="fwd" aria-label="Forward 10 seconds">${icon('forward')}</button>
          <span class="vol"><button data-a="mute" aria-label="Mute">${icon('volume')}</button><input type="range" min="0" max="100" value="100" aria-label="Volume"></span>
          <span class="clock">0:00 / 0:00</span><span class="grow"></span>
          <span class="speed"><button class="txt" data-a="speed" aria-haspopup="true" aria-expanded="false">1x</button><div class="rates" role="menu" hidden>${[2, 1.5, 1.25, 1, 0.75, 0.5].map(x => `<button role="menuitemradio" data-rate="${x}">${x}x</button>`).join('')}</div></span>
          <button data-a="theater" aria-label="Theater mode">${icon('theater')}</button><button data-a="full" aria-label="Full screen">${icon('full')}</button>
        </div></div></div>`;
  }

  // Credit lines like "Dissection: Dr. Name" become a role and a name; other lines stay as plain text.
  function creditHtml(text) {
    const lines = String(text || '').split(/\n+/).map(l => l.trim()).filter(Boolean);
    if (!lines.length) return '';
    const initials = n => n.replace(/^(dr|prof|md|mr|ms|mrs)\.?\s+/i, '').split(/\s+/).slice(0, 2).map(w => w[0] || '').join('').toUpperCase();
    const items = lines.map(l => { const m = l.match(/^([^:]{2,40}):\s*(.+)$/);
      return m ? `<li><span class="cr-av" aria-hidden="true">${esc(initials(m[2]) || '·')}</span><span class="cr-t"><small>${esc(m[1])}</small><b>${esc(m[2])}</b></span></li>` : `<li class="plain"><span class="cr-t"><b>${esc(l)}</b></span></li>`; }).join('');
    return `<section class="v-credit" aria-label="Credits"><h2><i>${icon('star')}</i>Credits</h2><ul>${items}</ul></section>`;
  }

  function watch(v) {
    const cat = catOf(v);
    const siblings = published().filter(x => x.category_id === v.category_id).sort(byOrder);
    const i = siblings.findIndex(x => x.id === v.id);
    const score = x => (x.region === v.region ? 2 : 0) + (x.category_id === v.category_id ? 1 : 0);
    const related = published().filter(x => x.id !== v.id && score(x)).sort((a, b) => score(b) - score(a) || byOrder(a, b)).slice(0, 6);
    const link = (x, label) => (x ? `<a class="btn ghost" href="#/video/${encodeURIComponent(x.id)}">${label}</a>` : '<span></span>');
    app.innerHTML = `<div class="watch" style="--accent:${color(cat?.accent)}"><div>
      ${v.youtube_id ? playerMarkup(v, cat) : `<div class="player"><div class="noimg">${thumb(v)}<b>No YouTube video has been added to this entry yet.</b></div></div>`}
      ${v.youtube_id ? '<p class="hint">Space or K plays and pauses. J and L skip 10 seconds, arrow keys skip 5. M mutes, T is theater, F is full screen. Double-tap the left or right side of the video to skip 10 seconds.</p>' : ''}
      <section class="fc-deck box" id="flashcards" hidden></section>
      <div class="meta"><span class="badge">${esc(cat?.name)}</span><span>${esc(v.region)}</span>${v.subcategory ? `<span>${esc(v.subcategory)}</span>` : ''}${v.is_published ? '' : '<span class="warn">Draft</span>'}</div>
      <h1>${esc(v.title)}</h1><div class="row"><button class="btn ghost like-btn" id="like" aria-pressed="false">${icon('heart')} <span>Like</span> <em></em></button><button class="btn ghost" id="studied">${icon('check')} <span></span></button><button class="btn ghost" id="save">${icon('bookmark')} <span></span></button></div>
      <p>${esc(v.description)}</p>
      ${creditHtml(v.credit)}
      <div class="two">${v.structures?.length ? `<div class="box"><div class="row between"><h2>Key structures</h2><button class="pill" id="selftest"></button></div><ul id="structures"></ul></div>` : ''}${v.clinical_note ? `<div class="box"><h2>Clinical correlation</h2><p>${esc(v.clinical_note)}</p></div>` : ''}</div>
      <div class="box"><h2>My notes</h2><form id="note-form" class="row"><input name="note" maxlength="300" placeholder="Write a note at this moment" aria-label="New note"><button class="btn">Add note</button></form><ul id="note-list"></ul></div>
      <div class="row between">${link(siblings[i - 1], icon('back') + ' Previous')}${link(siblings[i + 1], 'Next ' + icon('arrow'))}</div></div>
      <aside><h2>Related videos</h2>${related.length ? cards(related) : '<p class="empty">No related videos yet.</p>'}</aside></div>`;

    // Like: counted on this site, and (when a Google client id is set) also sent to the real YouTube video.
    const likeBtn = app.querySelector('#like');
    const likeDraw = (info, label) => { likeBtn.setAttribute('aria-pressed', !!info.mine); likeBtn.querySelector('span').textContent = label || (info.mine ? 'Liked' : 'Like'); likeBtn.querySelector('em').textContent = info.n ? info.n : ''; };
    window.AV.ytLike.preload();
    let likeInfo = { n: 0, mine: false };
    store.likeInfo(v.id).then(i => { likeInfo = i || likeInfo; likeDraw(likeInfo); }).catch(() => { likeBtn.hidden = true; }); // SQL not installed yet: hide it
    likeBtn.onclick = async () => {
      if (likeBtn.disabled) return;
      const on = !likeInfo.mine;
      const yt = v.youtube_id ? window.AV.ytLike.rate(v.youtube_id, on) : Promise.resolve(null); // start inside the click so the Google window may open
      likeBtn.disabled = true; likeDraw({ n: likeInfo.n + (on ? 1 : -1), mine: on });
      try { likeInfo = await store.setLike(v.id, on); likeDraw(likeInfo); }
      catch (e) { likeDraw(likeInfo); toast(e.message || 'Could not save your like.', 'err'); }
      likeBtn.disabled = false;
      const r = await yt;
      if (r === 'ok' && on) toast('Liked here and on YouTube.');
      else if (r === 'denied') toast('Liked here. YouTube was not given permission.');
      else if (r === 'error') toast('Liked here. It could not be sent to YouTube.', 'err');
    };
    const save = app.querySelector('#save');
    const label = () => { const on = saved().includes(v.id); save.setAttribute('aria-pressed', on); save.querySelector('span').textContent = on ? 'Saved' : 'Save for later'; };
    save.onclick = () => { const s = saved(); if (!local.set('av_bookmarks', s.includes(v.id) ? s.filter(x => x !== v.id) : [...s, v.id])) toast('Could not save. Browser storage is blocked.', 'err'); label(); };
    label();
    const mark = app.querySelector('#studied');
    const markLabel = () => { const on = study.studied().includes(v.id); mark.setAttribute('aria-pressed', on); mark.querySelector('span').textContent = on ? 'Studied' : 'Mark as studied'; };
    mark.onclick = () => { if (!study.setStudied(v.id, !study.studied().includes(v.id))) toast('Could not save. Browser storage is blocked.', 'err'); markLabel(); };
    markLabel();
    livePlayer = null;
    cleanup.push(AV.flashcards(app.querySelector('#flashcards'), v));
    study.selfTest(app, v.structures || []);
    study.notes(app, v.id, () => livePlayer);
    if (v.youtube_id) setupPlayer(v, renderId, siblings[i + 1]);
  }

  async function setupPlayer(v, mine, next) {
    const box = document.getElementById('player-box');
    try { await youtubeApi(); }
    catch {
      if (mine === renderId) box.outerHTML = `<div class="player"><div class="noimg"><b>The player could not load.</b><a href="https://www.youtube.com/watch?v=${encodeURIComponent(v.youtube_id)}" target="_blank" rel="noopener">Watch on YouTube</a></div></div>`;
      return;
    }
    if (mine !== renderId) return;
    const q = s => box.querySelector(s), all = s => box.querySelectorAll(s);
    const dock = q('.dock'), track = q('.track'), tip = q('.tip'), speedBtn = q('[data-a=speed]'), menu = q(".rates"), volume = q('.vol input'), burst = q('.burst');
    let playedAt = 0, ready = false, counted = false, counted90 = false, dragging = false, lastType = 'mouse', lastTap = { at: 0, x: 0 }, hideTimer, tapTimer, duration = v.duration_seconds || 0;
    const resume = progress()[v.id];
    let wantPlay = false;
    const player = new YT.Player('yt', {
      videoId: v.youtube_id, width: '100%', height: '100%', host: 'https://www.youtube-nocookie.com',
      playerVars: { controls: 0, disablekb: 1, fs: 0, rel: 0, iv_load_policy: 3, modestbranding: 1, playsinline: 1, origin: location.origin, start: resume && resume.d && resume.t / resume.d < 0.95 ? Math.floor(resume.t) : 0 },
      events: {
        onReady: () => {
          ready = true; livePlayer = player; dock.hidden = false;
          duration = player.getDuration() || duration;
          const vol = local.get('av_volume', 100), rate = local.get('av_rate', 1);
          player.setVolume(vol); volume.value = vol; player.setPlaybackRate(rate); rateLabel(player.getPlaybackRate());
          marks(); tick();
          if (wantPlay) player.playVideo();
        },
        onStateChange: e => {
          const S = YT.PlayerState, st = e.data;
          q('.spin').classList.toggle('on', st === S.BUFFERING);
          if (st === S.BUFFERING) return;
          const playing = st === S.PLAYING;
          if (playing && box.dataset.state !== 'playing') playedAt = Date.now();
          box.dataset.state = playing ? 'playing' : st === S.PAUSED ? 'paused' : st === S.ENDED ? 'ended' : box.dataset.state === 'idle' ? 'idle' : 'paused';
          q('[data-a=play]').innerHTML = icon(playing ? 'pause' : 'play', true);
          q('[data-a=play]').setAttribute('aria-label', playing ? 'Pause' : 'Play');
          q('.end').hidden = st !== S.ENDED;
          if (playing && !counted) {
            counted = true;
            let seen = false;
            try { seen = sessionStorage.getItem('viewed_' + v.id); sessionStorage.setItem('viewed_' + v.id, '1'); } catch {}
            if (!seen) store.addView(v.id).catch(() => {});
          }
          if (!playing) record();
          wake();
        },
        onPlaybackRateChange: e => rateLabel(e.data),
        onError: () => { box.dataset.state = 'idle'; q('.spin').classList.remove('on'); toast('This video cannot be played here. It may be private, deleted or not embeddable. Try again later.', 'err'); }
      }
    });

    function record() {
      if (!ready) return;
      const t = player.getCurrentTime(), d = player.getDuration();
      if (!d || t < 1) return;
      const p = progress(); p[v.id] = { t, d, at: Date.now() }; local.set('av_progress', p);
      // Mark as studied once, when the video is first watched to 90%.
      if (t / d >= 0.9 && !counted90) { counted90 = true; study.setStudied(v.id, true); const m = document.getElementById('studied'); if (m) { m.setAttribute('aria-pressed', 'true'); m.querySelector('span').textContent = 'Studied'; } }
    }
    function marks() {
      const items = (local.get('av_notes', {})[v.id] || []).filter(n => n.t !== null && duration);
      q('.marks').innerHTML = items.map(n => `<i style="left:${Math.min(100, n.t / duration * 100)}%"></i>`).join('');
      if (sugList) suggest(true);
    }
    function rateLabel(r) { speedBtn.textContent = r + 'x'; all('[data-rate]').forEach(b => b.setAttribute('aria-checked', Number(b.dataset.rate) === r)); }
    function setProgress(ratio) { track.style.setProperty('--p', ratio * 100 + '%'); track.setAttribute('aria-valuenow', Math.round(ratio * 100)); }
    function tick() {
      if (!ready) return;
      const t = player.getCurrentTime() || 0, d = player.getDuration() || duration;
      if (d && d !== duration) { duration = d; marks(); }
      q('.clock').textContent = `${time(t)} / ${time(d)}`;
      track.style.setProperty('--b', (player.getVideoLoadedFraction() || 0) * 100 + '%');
      if (!dragging && d) setProgress(t / d);
    }
    // "Watch this next": at the chosen time a small card offers another video.
    const sugList = (v.suggestions || []).map(x => ({ at: Number(x.at) || 0, note: x.note || '', to: published().find(o => o.id === x.id), shown: false })).filter(x => x.to);
    const sugEl = q('.sug'); let sugTimer;
    const hideSug = () => { sugEl.hidden = true; clearTimeout(sugTimer); };
    q('.sug-x').onclick = e => { e.preventDefault(); e.stopPropagation(); hideSug(); };
    sugEl.addEventListener('click', e => { if (e.target.closest('.sug-x')) return; record(); });
    function suggest(onlyMarks) {
      if (onlyMarks) { q('.marks').insertAdjacentHTML('beforeend', sugList.map(x => `<i class="smark" style="left:${duration ? Math.min(100, x.at / duration * 100) : 0}%"></i>`).join('')); return; }
      if (!sugList.length || player.getPlayerState() !== YT.PlayerState.PLAYING) return;
      const t = player.getCurrentTime();
      sugList.forEach(x => { if (x.shown || t < x.at) return; if (t > x.at + 6) { x.shown = true; return; } // skipped past it: do not show late
        x.shown = true; const c = catOf(x.to);
        sugEl.href = '#/video/' + encodeURIComponent(x.to.id); sugEl.style.setProperty('--accent', color(c?.accent));
        sugEl.querySelector('.sug-pic').innerHTML = thumb(x.to);
        sugEl.querySelector('small').textContent = x.note || 'Watch this next';
        sugEl.querySelector('b').textContent = x.to.title;
        sugEl.hidden = false; sugEl.classList.remove('in'); void sugEl.offsetWidth; sugEl.classList.add('in');
        clearTimeout(sugTimer); sugTimer = setTimeout(hideSug, 14000); });
    }
    cleanup.push(() => clearTimeout(sugTimer));
    let ticks = 0;
    const timer = setInterval(() => { tick(); suggest(); if (++ticks % 12 === 0 && player.getPlayerState() === YT.PlayerState.PLAYING) record(); }, 250);

    // Controls fade away while playing and come back on any movement.
    function wake() {
      box.classList.remove('hide-ui');
      clearTimeout(hideTimer);
      if (box.dataset.state === 'playing' && !menu.matches(':hover') && !dock.matches(':hover')) hideTimer = setTimeout(() => { if (!menu.hidden) return; box.classList.add('hide-ui'); }, Math.max(2600, 5600 - (Date.now() - playedAt)));
    }
    box.addEventListener('pointermove', wake);
    box.addEventListener('pointerdown', e => { lastType = e.pointerType; wake(); });
    box.addEventListener('focusin', wake);

    const toggle = () => { if (!ready) return; const st = player.getPlayerState(); (st === YT.PlayerState.PLAYING || st === YT.PlayerState.BUFFERING) ? player.pauseVideo() : player.playVideo(); };
    const jump = s => { if (!ready) return; player.seekTo(Math.max(0, Math.min((player.getDuration() || 1e9) - 0.5, player.getCurrentTime() + s)), true); if (Math.abs(s) >= 10) flash(s); tick(); };
    function flash(s) {
      burst.textContent = (s > 0 ? '+' : '−') + Math.abs(s) + ' s';
      burst.className = 'burst ' + (s > 0 ? 'right' : 'left');
      void burst.offsetWidth; burst.classList.add('go');
    }
    const mute = () => { if (!ready) return; const m = !player.isMuted(); m ? player.mute() : player.unMute(); q('[data-a=mute]').innerHTML = icon(m ? 'mute' : 'volume'); volume.value = m ? 0 : player.getVolume(); };
    const theater = () => document.querySelector('.watch').classList.toggle('theater');
    const full = () => {
      const native = document.fullscreenElement || document.webkitFullscreenElement;
      if (native) return (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      if (box.classList.contains('pseudo-full')) { box.classList.remove('pseudo-full'); return; }
      const request = box.requestFullscreen || box.webkitRequestFullscreen;
      // iPhone has no element full screen, so fill the screen with the page instead.
      if (request) request.call(box); else box.classList.add('pseudo-full');
    };

    // One press starts the video: show the loading state at once, and if the player is still loading, play as soon as it is ready.
    const startPlay = () => {
      box.dataset.state = 'loading'; q('.spin').classList.add('on');
      if (ready) player.playVideo(); else wantPlay = true;
    };
    q('.poster').onclick = startPlay;
    q('.poster').onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); startPlay(); } };
    q('.shield').onclick = e => {
      if (lastType === 'touch' && box.classList.contains('hide-ui')) return wake();
      const now = Date.now(), r = box.getBoundingClientRect(), x = (e.clientX - r.left) / r.width;
      if (now - lastTap.at < 300 && Math.abs(x - lastTap.x) < 0.2) {
        clearTimeout(tapTimer); lastTap.at = 0;
        return x < 0.35 ? jump(-10) : x > 0.65 ? jump(10) : full();
      }
      lastTap = { at: now, x };
      clearTimeout(tapTimer);
      if (ready && player.getPlayerState() !== YT.PlayerState.PLAYING && player.getPlayerState() !== YT.PlayerState.BUFFERING) return toggle(); // starting is instant
      tapTimer = setTimeout(toggle, 260);
    };
    dock.addEventListener('click', e => {
      const b = e.target.closest('[data-a],[data-rate]');
      if (!b) return;
      if (b.dataset.rate) { player.setPlaybackRate(Number(b.dataset.rate)); local.set('av_rate', Number(b.dataset.rate)); menu.hidden = true; speedBtn.setAttribute('aria-expanded', 'false'); return; }
      ({ play: toggle, back: () => jump(-10), fwd: () => jump(10), mute, theater, full, speed: () => { menu.hidden = !menu.hidden; speedBtn.setAttribute('aria-expanded', String(!menu.hidden)); } })[b.dataset.a]?.();
    });
    q('[data-a=replay]').onclick = () => { player.seekTo(0, true); player.playVideo(); };
    if (next) { const a = q('[data-next]'); a.href = '#/video/' + encodeURIComponent(next.id); a.hidden = false; }
    volume.oninput = e => { const n = +e.target.value; player.unMute(); player.setVolume(n); local.set('av_volume', n); q('[data-a=mute]').innerHTML = icon(n ? 'volume' : 'mute'); };
    const closeMenu = e => { if (!menu.hidden && !e.target.closest('.speed')) { menu.hidden = true; speedBtn.setAttribute('aria-expanded', 'false'); } };
    document.addEventListener('pointerdown', closeMenu);

    // Seek bar: press or drag anywhere on it, hover to preview the time.
    const ratioAt = e => { const r = track.getBoundingClientRect(); return Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)); };
    track.onpointerdown = e => { if (!ready) return; dragging = true; track.setPointerCapture(e.pointerId); setProgress(ratioAt(e)); };
    track.onpointermove = e => { const r = ratioAt(e); tip.style.left = r * 100 + '%'; tip.textContent = time(r * (duration || 0)); if (dragging) setProgress(r); };
    track.onpointerup = e => { if (!dragging) return; dragging = false; player.seekTo(ratioAt(e) * (player.getDuration() || duration), true); };
    track.onpointercancel = () => { dragging = false; };
    track.onkeydown = e => { if (e.key === 'Home') { e.preventDefault(); player.seekTo(0, true); } };

    const onNotes = () => marks();
    window.addEventListener('av-notes', onNotes);
    const keys = e => {
      if (!ready || e.ctrlKey || e.metaKey || e.altKey || e.target.closest('input,textarea,select,dialog')) return;
      const k = e.key.toLowerCase();
      if (k === 'escape') return box.classList.remove('pseudo-full');
      if (k === ' ' && e.target.closest('button,a')) return;
      const action = { ' ': toggle, k: toggle, j: () => jump(-10), l: () => jump(10), arrowleft: () => jump(-5), arrowright: () => jump(5), m: mute, t: theater, f: full }[k];
      if (action) { e.preventDefault(); action(); wake(); }
    };
    document.addEventListener('keydown', keys);
    window.addEventListener('pagehide', record);
    cleanup.push(() => { livePlayer = null; record(); clearInterval(timer); clearTimeout(hideTimer); clearTimeout(tapTimer); document.removeEventListener('keydown', keys); document.removeEventListener('pointerdown', closeMenu); window.removeEventListener('pagehide', record); window.removeEventListener('av-notes', onNotes); player.destroy(); });
  }

  const context = {
    get store() { return store; },
    adminLoaded: false,
    data: () => data,
    reload: async () => { data = await store.load(); },
    token: () => { const mine = renderId; return () => mine !== renderId; },
    youtubeApi: () => youtubeApi(),
    rerender: () => render()
  };

  // SEO: keep title, description, social tags and structured data in step with the page.
  const SITE = 'https://ahmed-istiaq.github.io/Anatomy-album/';
  const DEFAULT_TITLE = 'Anatomy Album | Cadaver Dissection Videos and 3D Anatomy for MBBS Students';
  const DEFAULT_DESC = 'Free anatomy learning for medical students: cadaver dissection videos, viscera demonstrations, an interactive 3D body with structure notes, and the VisceraX spotting guide. By Ahmed Istiaq.';
  function meta(sel, attr, val) { const el = document.head.querySelector(sel); if (el) el.setAttribute(attr, val); }
  function setSeo(view, arg) {
    let title = DEFAULT_TITLE, desc = DEFAULT_DESC, noindex = false, ld = null;
    const clip = (t, n) => { t = String(t || '').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1).trimEnd() + '…' : t; };
    try {
      if (view === 'reading-room') { title = 'Reading Room | Anatomy Album'; desc = 'A 3D bookshelf and page-turning reader connected to the Lamplight Library. Turn pages, try pens and open your own PDFs, EPUBs and notes.'; }
      else if (view === 'category') {
        const c = data.categories.find(x => x.slug === arg);
        if (c) { title = c.name + ' | Anatomy Album'; desc = clip(c.description, 158) || desc; }
      } else if (view === 'video') {
        const v = data.videos.find(x => x.id === arg);
        if (v) {
          title = v.title + ' | Anatomy Album';
          desc = clip(v.description && !/^Sample entry/.test(v.description) ? v.description : 'Watch ' + v.title + ' on Anatomy Album, a dissection and 3D anatomy library for medical students.', 158);
          const mins = Math.floor((v.duration_seconds || 0) / 60), secs = (v.duration_seconds || 0) % 60;
          ld = { '@context': 'https://schema.org', '@type': 'VideoObject', name: v.title, description: desc,
            thumbnailUrl: v.thumbnail_url || (v.youtube_id ? 'https://i.ytimg.com/vi/' + v.youtube_id + '/hqdefault.jpg' : SITE + 'img/og-image.png'),
            uploadDate: v.created_at || v.published_at || '2026-01-01', inLanguage: 'en', isFamilyFriendly: false,
            author: { '@type': 'Person', name: 'Ahmed Istiaq' }, publisher: { '@type': 'Organization', name: 'Anatomy Album' } };
          if (v.duration_seconds) ld.duration = 'PT' + (mins ? mins + 'M' : '') + secs + 'S';
          if (v.youtube_id) ld.embedUrl = 'https://www.youtube.com/embed/' + v.youtube_id;
        }
      } else if (view === 'library') { title = 'Anatomy Library | Anatomy Album'; desc = 'Browse every cadaver dissection and viscera demonstration video on Anatomy Album.'; }
      else if (view === 'manuals' || view === 'manual') { title = 'VisceraX Manuals | Anatomy Album'; desc = 'VisceraX: a guide to hold, orient and identify abdominal and pelvic specimens. Read online or download the PDF.'; }
      else if (view === 'search' || view === 'saved' || view === 'admin' || view === 'membership' || view === 'inbox') { noindex = true; title = (view === 'inbox' ? 'Messages' : view === 'admin' ? 'Admin' : view === 'membership' ? 'Membership' : view === 'saved' ? 'Saved videos' : 'Search') + ' | Anatomy Album'; }
      else if (view) { title = 'Anatomy Album'; noindex = true; }
    } catch (e) { /* keep defaults */ }
    document.title = title;
    meta('meta[name="description"]', 'content', desc);
    meta('meta[property="og:title"]', 'content', title);
    meta('meta[property="og:description"]', 'content', desc);
    meta('meta[name="twitter:title"]', 'content', title);
    meta('meta[name="twitter:description"]', 'content', desc);
    meta('meta[name="robots"]', 'content', noindex ? 'noindex,follow' : 'index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1');
    document.getElementById('ld-page')?.remove();
    if (ld) { const el = document.createElement('script'); el.type = 'application/ld+json'; el.id = 'ld-page'; el.textContent = JSON.stringify(ld); document.head.appendChild(el); }
  }

  async function render() {
    renderId++;
    cleanup.forEach(f => f());
    cleanup = [];
    const [path, query] = (location.hash || '#/').split('?');
    const parts = path.replace(/^#\/?/, '').split('/').map(p => { try { return decodeURIComponent(p); } catch { return p; } });
    const [view, arg] = parts;
    if (view === 'membership' && !window.AV.access.allowMembership()) { location.replace('#/'); return; }
    const params = new URLSearchParams(query);
    header(path === '#' ? '#/' : path);
    const stayAdmin = view === 'admin' && app.dataset.view === 'admin';
    if (!stayAdmin) window.scrollTo(0, 0);
    document.querySelector('dialog.palette')?.close();
    app.dataset.view = view || 'home';
    if (!stayAdmin && !matchMedia('(prefers-reduced-motion: reduce)').matches) app.animate([{ opacity: 0, filter: 'blur(6px)' }, { opacity: 1, filter: 'blur(0)' }], { duration: 320, easing: 'ease-out' });
    setSeo(view, arg);
    try {
      if (!view) home();
      else if (view === 'library' || view === 'search') browse(view, params);
      else if (view === 'category' && data.categories.some(c => c.slug === arg)) browse(view, params, data.categories.find(c => c.slug === arg));
      else if (view === 'video' && data.videos.some(v => v.id === arg)) { const v = data.videos.find(x => x.id === arg); watch(v); }
      else if (view === 'reading-room') { const off = window.AV.readingRoom.render(app); if (off) cleanup.push(off); }
      else if (view === 'manuals') { await window.AV.manuals.list(app); }
      else if (view === 'manual') { const off = await window.AV.manuals.read(app, arg, +params.get('page')); if (off) cleanup.push(off); }
      else if (view === 'saved') app.innerHTML = `<h1>Saved videos</h1><p class="hint">This list is kept on this device only.</p>${grid(published().filter(v => saved().includes(v.id)), 'Nothing saved yet. Open a video and choose Save for later.')}`;
      else if (view === 'membership') await window.AV.access.page(app);
      else if (view === 'inbox') { const off = await window.AV.inbox.page(app); if (off) cleanup.push(off); }
      else if (view === 'admin') await window.AV.admin.render(app, parts.slice(1), context);
      else app.innerHTML = '<p class="empty">Page not found. <a href="#/">Go to home</a></p>';
    } catch (e) { fail(e); }
  }

  function fail(e) {
    console.error(e);
    app.innerHTML = `<div class="box"><h1>Could not load</h1><p>${esc(e.message)}</p><button class="btn" onclick="location.reload()">Try again</button></div>`;
  }

  function scrollBar() {
    const bar = document.createElement('div');
    bar.className = 'sprog'; bar.setAttribute('aria-hidden', 'true');
    bar.innerHTML = '<i></i>';
    document.body.appendChild(bar);
    const fill = bar.firstChild; let tick = false;
    const draw = () => {
      tick = false;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const p = max > 40 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      bar.classList.toggle('on', max > 40);
      fill.style.transform = 'scaleX(' + p + ')';
    };
    const ask = () => { if (!tick) { tick = true; requestAnimationFrame(draw); } };
    window.addEventListener('scroll', ask, { passive: true });
    window.addEventListener('resize', ask);
    window.addEventListener('hashchange', () => { fill.style.transform = 'scaleX(0)'; setTimeout(ask, 120); });
    if (window.ResizeObserver) new ResizeObserver(ask).observe(document.body);
    ask();
  }

  (async function start() {
    app.innerHTML = `<div class="grid">${'<div class="skeleton"></div>'.repeat(6)}</div>`;
    try {
      store = window.AV.createStore();
      window.AV.store = store;
      await window.AV.auth.gate(store);
      await window.AV.access.gate(store);
      try { const go = sessionStorage.getItem('av_after'); if (go) { sessionStorage.removeItem('av_after'); if (/^#\/[a-z]+$/.test(go)) { if (go === '#/membership') window.AV.access.wantMembership(); location.hash = go; } } } catch (e) { /* no storage */ }
      await context.reload();
    } catch (e) { return fail(e); }
    window.addEventListener('hashchange', render);
    scrollBar();
    document.addEventListener('keydown', e => {
      const typing = e.target.closest?.('input,textarea,select');
      if (((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') || (e.key === '/' && !typing)) { e.preventDefault(); openSearch(); }
    });
    // Lamp effect: cards light up under the pointer.
    document.addEventListener('pointermove', e => {
      const el = e.target.closest?.('.card,.collection,.box,.regions a');
      if (!el) return;
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', e.clientX - r.left + 'px');
      el.style.setProperty('--my', e.clientY - r.top + 'px');
    }, { passive: true });
    render();
  })();
})();

// Remember the 3D models on this device (see sw.js).
if ('serviceWorker' in navigator) {
  addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(() => {});
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  });
}
