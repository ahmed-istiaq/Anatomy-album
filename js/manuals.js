// Manuals: guides stored in Supabase (private bucket). The list comes from the manuals table and every image or PDF is opened with a short-lived signed link.
(function () {
  const { esc, local, icon } = window.AV;
  const KEY = 'av_manual';
  let cache;
  const load = async () => {
    if (cache) return cache;
    let rows = (await window.AV.store.manuals()).filter(m => m.is_published !== false);
    if (window.AV.access && window.AV.access.isTrial()) {
      // Free trial: the demo files live on GitHub (demo/<id>/), the full guide needs paid access.
      let demo = {};
      try { const r = await fetch('demo/demo.json', { cache: 'no-cache' }); if (r.ok) demo = await r.json(); } catch (e) { /* no demos */ }
      rows = rows.map(m => demo[m.id]
        ? { ...m, _demo: true, _full: m.pages, pages: demo[m.id].pages, highlights: (m.highlights || []).filter(h => h.page <= demo[m.id].pages) }
        : { ...m, _locked: true });
    }
    cache = rows;
    return cache;
  };
  const TG = 'https://t.me/medinote_139';
  // The Telegram line is printed on every page except the cover page; this link sits exactly over it.
  const tgLink = n => n > 1 ? `<a class="man-tg" href="${TG}" target="_blank" rel="noopener" aria-label="Join telegram channel: ${TG}"></a>` : '';
  // On the last demo page the whole "unlock" card is a link to the Membership page.
  const unlockLink = (m, n) => m._demo && n === m.pages ? '<a class="man-unlock" href="#/membership" aria-label="Unlock the full guide with membership"></a>' : '';
  const demoPages = m => `${m.pages - 1} of ${m._full - 1}`;
  // Signed links last an hour; ask again after 50 minutes.
  const urls = {};
  const files = async m => {
    const u = urls[m.id];
    if (u && Date.now() - u.at < 3000000 && u.demo === !!m._demo) return u.v;
    const pn = n => `demo/${m.id}/p${String(n).padStart(2, '0')}.webp`;
    const v = m._demo ? { cover: `demo/${m.id}/cover.webp`, pages: Array.from({ length: m.pages }, (_, i) => pn(i + 1)), pdf: `demo/${m.id}/guide-demo.pdf` }
      : m._locked ? { cover: '', pages: [], pdf: '' }
      : await window.AV.store.manualUrls(m);
    urls[m.id] = { at: Date.now(), v, demo: !!m._demo };
    return v;
  };
  const reset = () => { cache = null; Object.keys(urls).forEach(k => delete urls[k]); };
  const lastPage = id => (local.get(KEY, {})[id] || 1);
  const savePage = (id, n) => { const all = local.get(KEY, {}); all[id] = n; local.set(KEY, all); };

  const initial = n => esc((n.replace(/^(md|dr|mr|ms)\.?\s+/i, '')[0] || '?').toUpperCase());
  function credit(m) {
    if (!m.author) return m.credit ? `<p class="man-credit plain">${esc(m.credit)}</p>` : '';
    return `<div class="man-credit">
      <div class="mc-by"><span class="mc-av">${initial(m.author)}</span><div><small>Created by</small><b>${esc(m.author)}</b></div></div>
      ${(m.thanks || []).length ? `<div class="mc-thx"><small>With special thanks to</small><div class="mc-chips">${m.thanks.map((t, i) => `<span class="mc-c${i % 3}"><i>${initial(t)}</i>${esc(t)}</span>`).join('')}</div></div>` : ''}
    </div>`;
  }

  async function list(app) {
    const items = await load();
    const fs = await Promise.all(items.map(files));
    if (!items.length) { app.innerHTML = '<section class="man-head"><h1>Manuals</h1></section><p class="empty">No manuals yet. Check back soon.</p>'; return; }
    app.innerHTML = `<section class="man-head"><h1>Manuals</h1><p class="hint">Read the guides here or download the PDF to keep offline.</p></section>
      <div class="man-grid">${items.map((m, k) => {
        const at = lastPage(m.id), f = fs[k];
        return `<article class="man-card"><a class="man-cover" href="#/manual/${esc(m.id)}" aria-label="Read ${esc(m.title)}">${f.cover ? `<img src="${esc(f.cover)}" alt="" loading="lazy">` : '<span class="man-lock" aria-hidden="true"></span>'}<span class="man-pages">${m._demo ? 'Free demo' : m._locked ? 'Premium' : m.pages + ' pages'}</span></a>
        <div class="man-body"><h2><a href="#/manual/${esc(m.id)}">${esc(m.title)}</a></h2><small>${esc(m.subtitle || '')}</small><p>${esc(m.description || '')}</p>
        <div class="chips">${(m.topics || []).map(t => `<span class="man-chip">${esc(t)}</span>`).join('')}</div>
        ${m._demo ? `<p class="man-demo-note">Free demo: ${demoPages(m)} pages. Pay to unlock the full guide.</p>` : ''}${m._locked ? `<p class="man-demo-note">This guide is for paid members.</p>` : ''}
        <div class="row">${m._locked ? `<a class="btn" href="#/membership">Unlock with membership</a>` : `<a class="btn" href="#/manual/${esc(m.id)}">${icon('play', true)} ${at > 1 ? `Continue from page ${at}` : m._demo ? 'Read the demo' : 'Read online'}</a>`}${f.pdf ? `<a class="btn ghost" href="${esc(f.pdf)}" download>${icon('download')} ${m._demo ? 'Demo PDF' : 'Download PDF'}</a>` : ''}${m._demo ? `<a class="btn ghost" href="#/membership">Unlock full</a>` : ''}</div>
        ${credit(m)}</div></article>`;
      }).join('')}</div>`;
  }

  async function read(app, id, start) {
    const items = await load(), m = items.find(x => x.id === id);
    if (!m) { app.innerHTML = '<p class="empty">Manual not found. <a href="#/manuals">See all manuals</a></p>'; return () => {}; }
    if (m._locked) { app.innerHTML = '<p class="empty">This guide is for paid members. <a href="#/membership">Unlock with membership</a></p>'; return () => {}; }
    document.title = m.title + ' · Anatomy Album';
    const f = await files(m);
    let current = Math.min(start > 0 ? start : lastPage(m.id), m.pages);
    const nums = Array.from({ length: m.pages }, (_, i) => i + 1);
    app.innerHTML = `<div class="man-bar"><a class="round" href="#/manuals" aria-label="Back to manuals">${icon('back')}</a>
        <div class="man-title"><b>${esc(m.title)}</b><small id="man-at">Page ${current} of ${m.pages}</small></div>
        <select id="man-jump" aria-label="Jump to page">${nums.map(n => `<option value="${n}" ${n === current ? 'selected' : ''}>Page ${n}</option>`).join('')}</select>
        ${f.pdf ? `<a class="btn ghost man-dl" href="${esc(f.pdf)}" download>${icon('download')}<span>${m._demo ? 'Demo PDF' : 'PDF'}</span></a>` : ''}</div>
      ${m._demo ? `<div class="man-demo"><b>Free demo.</b> You are reading ${demoPages(m)} pages. The full guide has ${m._full - 1}. <a href="#/membership">Unlock the full guide</a></div>` : ''}
      <div class="man-pagelist">${nums.map(n => `<figure class="man-page" id="mp${n}" data-n="${n}"><img src="${esc(f.pages[n - 1])}" alt="${esc(m.title)}, page ${n}" ${n <= current + 1 ? '' : 'loading="lazy"'} decoding="async">${tgLink(n)}${unlockLink(m, n)}</figure>`).join('')}</div>
      <p class="hint man-tip">Tip: pinch to zoom on a page. ${esc(m.credit || '')}</p>`;
    const at = app.querySelector('#man-at'), jump = app.querySelector('#man-jump');
    const show = n => { current = n; at.textContent = `Page ${n} of ${m.pages}`; jump.value = String(n); savePage(m.id, n); };
    const go = n => { n = Math.max(1, Math.min(m.pages, n)); app.querySelector('#mp' + n).scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
    jump.onchange = () => go(+jump.value);
    // The page with the most area in view (below the sticky bar) is the current page.
    const pages = [...app.querySelectorAll('.man-page')], bar = app.querySelector('.man-bar');
    let raf = 0;
    const measure = () => {
      raf = 0;
      const top = bar.getBoundingClientRect().bottom, bottom = innerHeight;
      let best = 0, most = 0;
      pages.forEach(f => {
        const r = f.getBoundingClientRect();
        const seen = Math.min(r.bottom, bottom) - Math.max(r.top, top);
        if (seen > most) { most = seen; best = +f.dataset.n; }
      });
      if (best && best !== current) show(best);
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(measure); };
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', onScroll);
    const io = { disconnect() { removeEventListener('scroll', onScroll); removeEventListener('resize', onScroll); if (raf) cancelAnimationFrame(raf); } };
    if (current > 1) requestAnimationFrame(() => app.querySelector('#mp' + current).scrollIntoView({ block: 'start' }));
    const key = e => {
      if (e.target.closest('input,textarea,select') || e.ctrlKey || e.metaKey) return;
      if (e.key === 'ArrowRight') go(current + 1);
      else if (e.key === 'ArrowLeft') go(current - 1);
    };
    document.addEventListener('keydown', key);
    return () => { io.disconnect(); document.removeEventListener('keydown', key); };
  }

  // Homepage feature: pages you can swipe or drag sideways. Tap the centred page to open the guide there.
  async function feature(host) {
    let items;
    try { items = await load(); } catch { return; }
    const m = items[0], hs = m && !m._locked && (m.highlights || []);
    if (!m || !hs.length) return;
    let f; try { f = await files(m); } catch { return; }
    if (!f.pages.some(Boolean)) return;
    host.hidden = false;
    host.innerHTML = `<div class="field-copy"><h2>${m.brand ? `<span class="vx">${esc(m.brand)}</span> ` : ''}${esc(m.headline || m.title)}</h2><p>${esc(m.tagline || m.subtitle || '')}</p>
        <div class="row"><a class="btn" href="#/manual/${esc(m.id)}">${icon('play', true)} Open guide</a>${f.pdf ? `<a class="btn ghost" href="${esc(f.pdf)}" download>${icon('download')} Download PDF</a>` : ''}</div>
      </div>
      <div class="flow" aria-label="Pages from ${esc(m.title)}"><div class="flow-track" tabindex="0">${hs.map(h => `<a class="flow-page" draggable="false" href="#/manual/${esc(m.id)}?page=${h.page}" data-label="${esc(h.label)}" aria-label="${esc(h.label)}, page ${h.page}">
          <img src="${esc(f.pages[h.page - 1] || '')}" alt="" draggable="false" loading="lazy"></a>`).join('')}</div>
        <div class="flow-bar"><button class="round" type="button" data-d="-1" aria-label="Previous page">${icon('back')}</button><span class="flow-label" aria-live="polite"></span><button class="round" type="button" data-d="1" aria-label="Next page">${icon('arrow')}</button></div></div>`;
    const track = host.querySelector('.flow-track'), pages = [...track.children], label = host.querySelector('.flow-label');
    let active = -1, raf = 0, dragged = false;
    const step = () => pages[0].offsetWidth + (parseFloat(getComputedStyle(track).columnGap) || 14);
    const center = i => pages[i].offsetLeft + pages[i].offsetWidth / 2 - track.clientWidth / 2;
    function paint() {
      raf = 0;
      const mid = track.scrollLeft + track.clientWidth / 2, w = step();
      let best = 0, bd = 1e9;
      pages.forEach((p, i) => {
        const d = (p.offsetLeft + p.offsetWidth / 2 - mid) / w, ad = Math.abs(d);
        if (ad < bd) { bd = ad; best = i; }
        p.style.transform = `perspective(900px) translateX(${(-d * 6).toFixed(1)}px) rotateY(${Math.max(-46, Math.min(46, -d * 30)).toFixed(1)}deg) scale(${(1.16 - Math.min(ad, 2) * 0.15).toFixed(3)})`;
        p.style.opacity = String(Math.max(.35, 1 - ad * .28).toFixed(2));
        p.style.zIndex = String(10 - Math.round(ad));
      });
      if (best !== active) { active = best; label.textContent = pages[best].dataset.label; pages.forEach((p, i) => p.classList.toggle('on', i === best)); }
    }
    const queue = () => { if (!raf) raf = requestAnimationFrame(paint); };
    const to = i => track.scrollTo({ left: center(Math.max(0, Math.min(pages.length - 1, i))), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    track.addEventListener('dragstart', e => e.preventDefault());
    track.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    host.querySelectorAll('[data-d]').forEach(b => { b.onclick = () => to(Math.max(0, active) + +b.dataset.d); });
    track.onkeydown = e => { if (e.key === 'ArrowRight') { e.preventDefault(); to(active + 1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); to(active - 1); } };
    // Mouse drag (touch already scrolls natively).
    let down = false, sx = 0, sl = 0;
    track.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; down = true; dragged = false; sx = e.clientX; sl = track.scrollLeft; });
    window.addEventListener('pointermove', e => {
      if (!down) return;
      const dx = e.clientX - sx;
      if (Math.abs(dx) > 5 && !dragged) { dragged = true; track.classList.add('dragging'); }
      if (dragged) track.scrollLeft = sl - dx;
    });
    window.addEventListener('pointerup', () => {
      if (!down) return; down = false;
      if (dragged) { track.classList.remove('dragging'); to(active); setTimeout(() => { dragged = false; }, 0); }
    });
    track.addEventListener('click', e => {
      const a = e.target.closest('.flow-page'); if (!a) return;
      const i = pages.indexOf(a);
      if (dragged || i !== active) { e.preventDefault(); if (!dragged) to(i); }
    });
    // Auto-advance every few seconds; it stops when the visitor touches the pages and while they are off screen.
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let pausedUntil = 0, visible = true;
    const hold = (ms = 9000) => { pausedUntil = Date.now() + ms; };
    ['pointerdown', 'touchstart', 'wheel', 'keydown', 'focusin'].forEach(ev => track.addEventListener(ev, () => hold(), { passive: true }));
    host.querySelectorAll('[data-d]').forEach(b => b.addEventListener('click', () => hold()));
    track.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') hold(5000); });
    if ('IntersectionObserver' in window) new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(host);
    const tick = setInterval(() => {
      if (!host.isConnected) return clearInterval(tick);
      if (reduce || !visible || document.hidden || down || Date.now() < pausedUntil) return;
      to(active >= pages.length - 1 ? 0 : active + 1);
    }, 3500);
    const start = Math.floor(pages.length / 2);
    requestAnimationFrame(() => { track.scrollLeft = center(start); paint(); });
  }

  window.AV.manuals = { list, read, feature, reset };
})();
