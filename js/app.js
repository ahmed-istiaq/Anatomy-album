// Router and public screens.
(function () {
  const { esc, icon, color, time, thumb, card, toast, REGIONS, local, atlas, study } = window.AV;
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
  const row = (title, list, link) => (list.length ? `<section><div class="row between"><h2>${title}</h2>${link || ''}</div><div class="rail">${cards(list)}</div></section>` : '');

  function header(route) {
    const links = [['#/', 'Home'], ...data.categories.map(c => ['#/category/' + encodeURIComponent(c.slug), c.name]), ['#/library', 'Anatomy Library'], ['#/saved', 'Saved']];
    const el = document.getElementById('header');
    el.innerHTML = `<div class="wrap bar-top"><a class="logo" href="#/"><span>${icon('scalpel')}</span><em>Anatomy Vault</em></a>
      <nav id="nav">${links.map(([h, n]) => `<a href="${esc(h)}" class="${h === route ? 'on' : ''}">${esc(n)}</a>`).join('')}</nav>
      <div class="tools"><button class="quick" id="quick" aria-label="Quick search">${icon('search')}<span>Search</span><kbd>Ctrl K</kbd></button>
      <button class="round" id="theme" aria-label="Switch light or dark theme">${icon('sun')}</button><a href="#/admin" class="pill">${route.startsWith('#/admin') ? 'Admin' : 'Admin Login'}</a>
      <button class="round menu" aria-label="Menu" aria-expanded="false" aria-controls="nav">${icon('menu')}</button></div></div>`;
    const menu = el.querySelector('.menu');
    menu.onclick = () => menu.setAttribute('aria-expanded', el.classList.toggle('open'));
    el.classList.remove('open');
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
      <section><h2>Your study map</h2><div class="regions">${REGIONS.map(r => {
        const { total: n, studied: k } = stats[r];
        return `<a href="#/library?region=${encodeURIComponent(r)}" data-hot-card="${r}"><span class="ring" style="--p:${n ? Math.round(k / n * 100) : 0}"><b>${k}/${n}</b></span><span>${r}</span></a>`;
      }).join('')}</div></section>
      ${list.length ? '' : '<p class="empty">No videos have been published yet.</p>'}
      ${hero ? `<section class="spotlight" style="--accent:${color(catOf(hero)?.accent)}"><a class="thumb" href="#/video/${encodeURIComponent(hero.id)}" aria-label="Play ${esc(hero.title)}">${thumb(hero)}<span class="orb">${icon('play', true)}</span></a>
        <div><span class="badge">${esc(catOf(hero)?.name)}</span><h2>${esc(hero.title)}</h2><p>${esc(hero.description)}</p><p>${esc(hero.region)}${hero.duration_seconds ? ', ' + time(hero.duration_seconds) : ''}</p></div></section>` : ''}
      ${row('Continue watching', continuing)}
      <section><h2>Collections</h2><div class="bento">${data.categories.map(c => `<a class="collection" style="--accent:${color(c.accent)}" href="#/category/${encodeURIComponent(c.slug)}">
        <i>${icon(c.icon)}</i><h3>${esc(c.name)}</h3><p>${esc(c.description)}</p><span class="badge">${list.filter(v => v.category_id === c.id).length} videos</span></a>`).join('')}</div></section>
      ${row('Featured videos', list.filter(v => v.is_featured).sort(byOrder))}
      ${row('Recently added', [...list].sort(byRecent).slice(0, 10), '<a href="#/library">View all</a>')}
      ${row('Recently watched', watched)}
      ${REGIONS.map(r => row(r, list.filter(v => v.region === r).sort(byOrder), `<a href="#/library?region=${encodeURIComponent(r)}">View all</a>`)).join('')}`;
    atlas.bind(app, stats, list);
    const random = app.querySelector('#random');
    if (random) random.onclick = () => {
      const fresh = list.filter(v => !done.includes(v.id));
      const pool = fresh.length ? fresh : list;
      location.hash = '#/video/' + encodeURIComponent(pool[Math.floor(Math.random() * pool.length)].id);
    };
  }

  // One browser for category, library and search: text, category, region and sort, all kept in the URL.
  function browse(view, params, category) {
    const isSearch = view === 'search';
    const state = { q: params.get('q') || '', region: params.get('region') || '', cat: category?.id || params.get('cat') || '', sort: params.get('sort') || (isSearch ? 'recent' : 'order') };
    if (!sorters[state.sort]) state.sort = 'recent';
    app.innerHTML = `<div class="box" style="--accent:${color(category?.accent)}"><h1>${esc(category?.name || (isSearch ? 'Search' : 'Anatomy Library'))}</h1>
        ${category ? `<p>${esc(category.description)}</p>` : ''}
        <input id="q" type="search" value="${esc(state.q)}" placeholder="Search by title, structure, region or category" aria-label="Search videos">
        <div class="row between"><span id="count" aria-live="polite"></span><label class="inline">Sort <select id="sort">${Object.entries(sortNames).map(([k, n]) => `<option value="${k}" ${k === state.sort ? 'selected' : ''}>${n}</option>`).join('')}</select></label></div></div>
      ${category ? '' : `<div class="chips" id="cats">${[['', 'All Videos'], ...data.categories.map(c => [c.id, c.name])].map(([id, n]) => `<button class="chip" data-cat="${esc(id)}">${esc(n)}</button>`).join('')}</div>`}
      <div class="chips" id="regions">${['', ...REGIONS].map(r => `<button class="chip" data-region="${r}">${r || 'All Regions'}</button>`).join('')}</div><div id="results"></div>`;
    const draw = () => {
      const words = state.q.toLowerCase().split(/\s+/).filter(Boolean);
      const list = published().filter(v => {
        const text = [v.title, v.region, v.subcategory, v.description, (v.structures || []).join(' '), catOf(v)?.name].join(' ').toLowerCase();
        return (!state.cat || v.category_id === state.cat) && (!state.region || v.region === state.region) && words.every(w => text.includes(w));
      }).sort(sorters[state.sort]);
      app.querySelector('#count').textContent = `${list.length} ${list.length === 1 ? 'video' : 'videos'}`;
      app.querySelector('#results').innerHTML = grid(list, 'No videos match. Try a different word or filter.');
      app.querySelectorAll('[data-region]').forEach(b => b.setAttribute('aria-pressed', b.dataset.region === state.region));
      app.querySelectorAll('[data-cat]').forEach(b => b.setAttribute('aria-pressed', b.dataset.cat === state.cat));
    };
    const sync = () => {
      const p = new URLSearchParams();
      for (const k of ['q', 'region', 'sort']) if (state[k]) p.set(k, state[k]);
      if (state.cat && !category) p.set('cat', state.cat);
      history.replaceState(null, '', location.hash.split('?')[0] + '?' + p);
      draw();
    };
    app.querySelector('#q').oninput = e => { state.q = e.target.value; sync(); };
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

  function watch(v) {
    const cat = catOf(v);
    const siblings = published().filter(x => x.category_id === v.category_id).sort(byOrder);
    const i = siblings.findIndex(x => x.id === v.id);
    const score = x => (x.region === v.region ? 2 : 0) + (x.category_id === v.category_id ? 1 : 0);
    const related = published().filter(x => x.id !== v.id && score(x)).sort((a, b) => score(b) - score(a) || byOrder(a, b)).slice(0, 6);
    const link = (x, label) => (x ? `<a class="btn ghost" href="#/video/${encodeURIComponent(x.id)}">${label}</a>` : '<span></span>');
    app.innerHTML = `<div class="watch" style="--accent:${color(cat?.accent)}"><div>
      <div class="player" id="player-box">${v.youtube_id ? '<div id="yt"></div>' : `<div class="noimg">${thumb(v)}<b>No YouTube video has been added to this entry yet.</b></div>`}</div>
      <div class="controls" id="controls" hidden>
        <button id="play" aria-label="Play or pause">${icon('play', true)}</button><button id="mute" aria-label="Mute or unmute">${icon('volume')}</button>
        <input id="volume" type="range" min="0" max="100" value="100" aria-label="Volume"><span id="clock">0:00 / 0:00</span>
        <input id="seek" type="range" min="0" max="1000" value="0" aria-label="Seek">
        <label class="inline">Speed <select id="speed">${[0.5, 0.75, 1, 1.25, 1.5, 2].map(s => `<option value="${s}" ${s === 1 ? 'selected' : ''}>${s}x</option>`).join('')}</select></label>
        <button id="theater" aria-label="Theater mode">${icon('theater')}</button><button id="full" aria-label="Fullscreen">${icon('full')}</button></div>
      ${v.youtube_id ? '<p class="hint">Shortcuts: Space or K play, J and L skip 10s, arrows skip 5s, M mute, T theater, F fullscreen. Quality and captions are in the YouTube player settings.</p>' : ''}
      <div class="meta"><span class="badge">${esc(cat?.name)}</span><span>${esc(v.region)}</span>${v.subcategory ? `<span>${esc(v.subcategory)}</span>` : ''}${v.is_published ? '' : '<span class="warn">Draft</span>'}</div>
      <h1>${esc(v.title)}</h1><div class="row"><button class="btn ghost" id="studied">${icon('check')} <span></span></button><button class="btn ghost" id="save">${icon('bookmark')} <span></span></button></div>
      <p>${esc(v.description)}</p>
      <div class="two">${v.structures?.length ? `<div class="box"><div class="row between"><h2>Key structures</h2><button class="pill" id="selftest"></button></div><ul id="structures"></ul></div>` : ''}${v.clinical_note ? `<div class="box"><h2>Clinical correlation</h2><p>${esc(v.clinical_note)}</p></div>` : ''}</div>
      <div class="box"><h2>My notes</h2><form id="note-form" class="row"><input name="note" maxlength="300" placeholder="Write a note at this moment" aria-label="New note"><button class="btn">Add note</button></form><ul id="note-list"></ul></div>
      <div class="row between">${link(siblings[i - 1], icon('back') + ' Previous')}${link(siblings[i + 1], 'Next ' + icon('arrow'))}</div></div>
      <aside><h2>Related videos</h2>${related.length ? cards(related) : '<p class="empty">No related videos yet.</p>'}</aside></div>`;

    const save = app.querySelector('#save');
    const label = () => { const on = saved().includes(v.id); save.setAttribute('aria-pressed', on); save.querySelector('span').textContent = on ? 'Saved' : 'Save for later'; };
    save.onclick = () => { const s = saved(); if (!local.set('av_bookmarks', s.includes(v.id) ? s.filter(x => x !== v.id) : [...s, v.id])) toast('Could not save. Browser storage is blocked.', 'err'); label(); };
    label();
    const mark = app.querySelector('#studied');
    const markLabel = () => { const on = study.studied().includes(v.id); mark.setAttribute('aria-pressed', on); mark.querySelector('span').textContent = on ? 'Studied' : 'Mark as studied'; };
    mark.onclick = () => { if (!study.setStudied(v.id, !study.studied().includes(v.id))) toast('Could not save. Browser storage is blocked.', 'err'); markLabel(); };
    markLabel();
    livePlayer = null;
    study.selfTest(app, v.structures || []);
    study.notes(app, v.id, () => livePlayer);
    if (v.youtube_id) setupPlayer(v, renderId);
  }

  async function setupPlayer(v, mine) {
    const box = document.getElementById('player-box');
    try { await youtubeApi(); }
    catch {
      if (mine === renderId) box.innerHTML = `<div class="noimg"><b>The player could not load.</b><a href="https://www.youtube.com/watch?v=${encodeURIComponent(v.youtube_id)}" target="_blank" rel="noopener">Watch on YouTube</a></div>`;
      return;
    }
    if (mine !== renderId) return;
    const $ = id => document.getElementById(id);
    let ready = false, counted = false, counted90 = false, seeking = false;
    const resume = progress()[v.id];
    const player = new YT.Player('yt', {
      videoId: v.youtube_id, width: '100%', height: '100%', host: 'https://www.youtube-nocookie.com',
      playerVars: { rel: 0, playsinline: 1, origin: location.origin, start: resume && resume.d && resume.t / resume.d < 0.95 ? Math.floor(resume.t) : 0 },
      events: {
        onReady: () => { ready = true; livePlayer = player; $('controls') && ($('controls').hidden = false); },
        onStateChange: e => {
          const playing = e.data === YT.PlayerState.PLAYING;
          if ($('play')) $('play').innerHTML = icon(playing ? 'pause' : 'play', true);
          if (playing && !counted) {
            counted = true;
            let seen = false;
            try { seen = sessionStorage.getItem('viewed_' + v.id); sessionStorage.setItem('viewed_' + v.id, '1'); } catch {}
            if (!seen) store.addView(v.id).catch(() => {});
          }
          if (!playing) record();
        },
        onPlaybackRateChange: e => { if ($('speed')) $('speed').value = String(e.data); },
        onError: () => toast('This video cannot be played here. It may be private, deleted or not embeddable.', 'err')
      }
    });
    function record() {
      if (!ready) return;
      const t = player.getCurrentTime(), d = player.getDuration();
      if (!d || t < 1) return;
      const p = progress(); p[v.id] = { t, d, at: Date.now() }; local.set('av_progress', p);
      // Mark as studied once, when the video is first watched to 90%.
      if (t / d >= 0.9 && !counted90) { counted90 = true; study.setStudied(v.id, true); const m = $('studied'); if (m) { m.setAttribute('aria-pressed', 'true'); m.querySelector('span').textContent = 'Studied'; } }
    }
    let ticks = 0;
    const timer = setInterval(() => {
      if (!ready) return;
      const t = player.getCurrentTime() || 0, d = player.getDuration() || 0;
      $('clock').textContent = `${time(t)} / ${time(d)}`;
      if (!seeking && d) $('seek').value = Math.round(t / d * 1000);
      if (++ticks % 6 === 0 && player.getPlayerState() === YT.PlayerState.PLAYING) record();
    }, 500);

    const toggle = () => (player.getPlayerState() === YT.PlayerState.PLAYING ? player.pauseVideo() : player.playVideo());
    const jump = s => player.seekTo(Math.max(0, player.getCurrentTime() + s), true);
    const mute = () => { const m = !player.isMuted(); m ? player.mute() : player.unMute(); $('mute').innerHTML = icon(m ? 'mute' : 'volume'); };
    const theater = () => document.querySelector('.watch').classList.toggle('theater');
    const full = () => {
      if (document.fullscreenElement) return document.exitFullscreen();
      const el = box.querySelector('iframe') || box;
      (el.requestFullscreen || el.webkitRequestFullscreen)?.call(el);
    };
    $('play').onclick = toggle; $('mute').onclick = mute; $('theater').onclick = theater; $('full').onclick = full;
    $('volume').oninput = e => { player.unMute(); player.setVolume(+e.target.value); $('mute').innerHTML = icon('volume'); };
    $('speed').onchange = e => player.setPlaybackRate(+e.target.value);
    $('seek').oninput = () => { seeking = true; };
    $('seek').onchange = e => { player.seekTo(player.getDuration() * e.target.value / 1000, true); seeking = false; };
    const keys = e => {
      if (!ready || e.ctrlKey || e.metaKey || e.altKey || e.target.closest('input,textarea,select,dialog')) return;
      const k = e.key.toLowerCase();
      if (k === ' ' && e.target.closest('button,a')) return;
      const action = { ' ': toggle, k: toggle, j: () => jump(-10), l: () => jump(10), arrowleft: () => jump(-5), arrowright: () => jump(5), m: mute, t: theater, f: full }[k];
      if (action) { e.preventDefault(); action(); }
    };
    document.addEventListener('keydown', keys);
    window.addEventListener('pagehide', record);
    cleanup.push(() => { livePlayer = null; record(); clearInterval(timer); document.removeEventListener('keydown', keys); window.removeEventListener('pagehide', record); player.destroy(); });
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

  async function render() {
    renderId++;
    cleanup.forEach(f => f());
    cleanup = [];
    const [path, query] = (location.hash || '#/').split('?');
    const parts = path.replace(/^#\/?/, '').split('/').map(p => { try { return decodeURIComponent(p); } catch { return p; } });
    const [view, arg] = parts;
    const params = new URLSearchParams(query);
    header(path === '#' ? '#/' : path);
    window.scrollTo(0, 0);
    document.querySelector('dialog.palette')?.close();
    app.dataset.view = view || 'home';
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) app.animate([{ opacity: 0, filter: 'blur(6px)' }, { opacity: 1, filter: 'blur(0)' }], { duration: 320, easing: 'ease-out' });
    document.title = 'Anatomy Vault';
    try {
      if (!view) home();
      else if (view === 'library' || view === 'search') browse(view, params);
      else if (view === 'category' && data.categories.some(c => c.slug === arg)) browse(view, params, data.categories.find(c => c.slug === arg));
      else if (view === 'video' && data.videos.some(v => v.id === arg)) { const v = data.videos.find(x => x.id === arg); document.title = v.title + ' · Anatomy Vault'; watch(v); }
      else if (view === 'saved') app.innerHTML = `<h1>Saved videos</h1><p class="hint">This list is kept on this device only.</p>${grid(published().filter(v => saved().includes(v.id)), 'Nothing saved yet. Open a video and choose Save for later.')}`;
      else if (view === 'admin') await window.AV.admin.render(app, parts.slice(1), context);
      else app.innerHTML = '<p class="empty">Page not found. <a href="#/">Go to home</a></p>';
    } catch (e) { fail(e); }
  }

  function fail(e) {
    console.error(e);
    app.innerHTML = `<div class="box"><h1>Could not load</h1><p>${esc(e.message)}</p><button class="btn" onclick="location.reload()">Try again</button></div>`;
  }

  (async function start() {
    app.innerHTML = `<div class="grid">${'<div class="skeleton"></div>'.repeat(6)}</div>`;
    try { store = window.AV.createStore(); await context.reload(); }
    catch (e) { return fail(e); }
    window.addEventListener('hashchange', render);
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
